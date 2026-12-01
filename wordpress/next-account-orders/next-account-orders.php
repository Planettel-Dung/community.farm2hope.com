<?php
/**
 * Plugin Name: Next.js Account Orders API
 * Description: Exposes WooCommerce orders to authenticated customers and store managers.
 * Version: 1.2.0
 * License: MIT
 */

if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', function () {
    register_rest_route('next-account/v1', '/orders', [
        'methods' => WP_REST_Server::READABLE,
        'callback' => 'next_account_get_customer_orders',
        'permission_callback' => '__return_true',
        'args' => [
            'page' => [
                'default' => 1,
                'sanitize_callback' => 'absint',
                'validate_callback' => function ($value) {
                    return is_numeric($value)
                        && (int) $value >= 1
                        && (int) $value <= 1000;
                },
            ],
        ],
    ]);

    register_rest_route('next-account/v1', '/orders/(?P<order_id>\d+)', [
        'methods' => WP_REST_Server::READABLE,
        'callback' => 'next_account_get_customer_order',
        'permission_callback' => '__return_true',
        'args' => [
            'order_id' => [
                'validate_callback' => function ($value) {
                    return is_numeric($value) && (int) $value > 0;
                },
            ],
        ],
    ]);
});

function next_account_get_customer_orders(WP_REST_Request $request) {
    $customer_id = get_current_user_id();
    if (!$customer_id) {
        return new WP_Error(
            'next_account_unauthorized',
            'A valid JWT must resolve to a WordPress user.',
            ['status' => 401]
        );
    }

    if (!function_exists('wc_get_orders') || !class_exists('WC_Order')) {
        return new WP_Error(
            'next_account_woocommerce_unavailable',
            'WooCommerce must be active to load customer orders.',
            ['status' => 503]
        );
    }

    $can_view_all_orders = current_user_can('manage_woocommerce');
    $page = max(1, (int) $request->get_param('page'));
    $query = [
        'limit' => 10,
        'page' => $page,
        'paginate' => true,
        'orderby' => 'date',
        'order' => 'DESC',
        'return' => 'objects',
    ];
    if (!$can_view_all_orders) {
        $query['customer'] = $customer_id;
    }

    $result = wc_get_orders($query);

    if (
        !is_object($result)
        || !isset($result->orders, $result->total, $result->max_num_pages)
        || !is_array($result->orders)
    ) {
        return new WP_Error(
            'next_account_orders_unavailable',
            'Orders could not be loaded.',
            ['status' => 500]
        );
    }

    $orders = [];
    foreach ($result->orders as $order) {
        if (
            !$order instanceof WC_Order
            || (!$can_view_all_orders && (int) $order->get_customer_id() !== $customer_id)
        ) {
            continue;
        }

        $orders[] = next_account_format_order($order);
    }

    return rest_ensure_response([
        'orders' => $orders,
        'page' => $page,
        'per_page' => 10,
        'total' => (int) $result->total,
        'total_pages' => (int) $result->max_num_pages,
    ]);
}

function next_account_get_customer_order(WP_REST_Request $request) {
    $customer_id = get_current_user_id();
    if (!$customer_id) {
        return new WP_Error(
            'next_account_unauthorized',
            'A valid JWT must resolve to a WordPress user.',
            ['status' => 401]
        );
    }

    if (!function_exists('wc_get_order') || !class_exists('WC_Order')) {
        return new WP_Error(
            'next_account_woocommerce_unavailable',
            'WooCommerce must be active to load customer orders.',
            ['status' => 503]
        );
    }

    $order = wc_get_order((int) $request->get_param('order_id'));
    $can_view_all_orders = current_user_can('manage_woocommerce');
    if (
        !$order instanceof WC_Order
        || (!$can_view_all_orders && (int) $order->get_customer_id() !== $customer_id)
    ) {
        return new WP_Error(
            'next_account_order_not_found',
            'The requested order was not found.',
            ['status' => 404]
        );
    }

    return rest_ensure_response(next_account_format_order($order, true));
}

function next_account_format_order(WC_Order $order, $include_details = false) {
    $items = [];
    foreach ($order->get_items() as $item) {
        $order_item = [
            'name' => wp_strip_all_tags($item->get_name()),
            'quantity' => (int) $item->get_quantity(),
            'total' => (string) $item->get_total(),
        ];
        if ($include_details) {
            $order_item['subtotal'] = (string) $item->get_subtotal();
            $order_item['total_tax'] = (string) $item->get_total_tax();
        }
        $items[] = $order_item;
    }

    $created = $order->get_date_created();
    $data = [
        'id' => (int) $order->get_id(),
        'number' => (string) $order->get_order_number(),
        'status' => (string) wc_get_order_status_name($order->get_status()),
        'date_created' => $created ? $created->date('c') : null,
        'total' => (string) $order->get_total(),
        'currency' => (string) $order->get_currency(),
        'items' => $items,
    ];

    if ($include_details) {
        $data['discount_total'] = (string) $order->get_discount_total();
        $data['shipping_total'] = (string) $order->get_shipping_total();
        $data['total_tax'] = (string) $order->get_total_tax();
        $data['payment_method'] = (string) $order->get_payment_method_title();
        $data['shipping_method'] = (string) $order->get_shipping_method();
    }

    return $data;
}
