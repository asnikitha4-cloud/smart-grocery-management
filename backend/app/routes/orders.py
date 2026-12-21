import json
import sqlite3
import uuid
from datetime import datetime, timezone

from flask import Blueprint, current_app, jsonify, request

from app.database import get_db
from app.models.order import serialize_order


orders_bp = Blueprint('orders', __name__)
ALLOWED_PAYMENT_METHODS = {'Cash on Delivery'}
CANCELLABLE_STATUSES = {'Order Placed', 'Pending', 'Confirmed'}


class OrderRequestError(Exception):
    def __init__(self, code, message, status_code):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


def _validate_order_payload(payload):
    if not isinstance(payload, dict):
        raise OrderRequestError('invalid_body', 'Request body must be a JSON object.', 400)

    customer_email = payload.get('customer_email')
    customer_name = payload.get('customer_name')
    delivery_address = payload.get('delivery_address')
    items = payload.get('items')
    payment_method = payload.get('payment_method', 'Cash on Delivery')

    if not isinstance(customer_email, str) or '@' not in customer_email:
        raise OrderRequestError('invalid_customer_email', 'A valid customer_email is required.', 400)
    if not isinstance(customer_name, str) or len(customer_name.strip()) < 2:
        raise OrderRequestError('invalid_customer_name', 'A customer_name is required.', 400)
    if not isinstance(delivery_address, dict) or not delivery_address:
        raise OrderRequestError('invalid_delivery_address', 'A delivery_address object is required.', 400)
    if not isinstance(items, list) or not items:
         raise OrderRequestError('empty_order', 'At least one product is required.', 400)

    if not isinstance(payment_method, str) or payment_method not in ALLOWED_PAYMENT_METHODS:
         raise OrderRequestError(
        'payment_not_supported',
        'Only Cash on Delivery can be placed until an online gateway is connected.',
        409,
        
        )
    quantities = {}
    for item in items:
        if not isinstance(item, dict):
            raise OrderRequestError('invalid_order_item', 'Each order item must be an object.', 400)
        product_id = item.get('product_id') or item.get('productId')
        product_name = item.get('name') or item.get('product_name')
        quantity = item.get('quantity')
        if isinstance(quantity, bool) or not isinstance(quantity, int) or quantity <= 0:
            raise OrderRequestError('invalid_quantity', 'Product quantities must be positive integers.', 400)
        if not product_id and (not isinstance(product_name, str) or not product_name.strip()):
            raise OrderRequestError('invalid_product', 'Each item requires product_id or name.', 400)
        key = ('id', str(product_id)) if product_id else ('name', product_name.strip())
        quantities[key] = quantities.get(key, 0) + quantity

    return {
        'customer_email': customer_email.strip().lower(),
        'customer_name': customer_name.strip(),
        'phone': str(payload.get('phone', '')).strip(),
        'delivery_address': delivery_address,
        'delivery_instructions': str(payload.get('delivery_instructions', '')).strip(),
        'delivery_date': str(payload.get('delivery_date', '')).strip(),
        'payment_method': payment_method,
        'quantities': quantities,
    }


def _get_product(connection, key):
    field, value = key
    if field == 'id':
        return connection.execute('SELECT * FROM products WHERE id = ?', (value,)).fetchone()
    return connection.execute('SELECT * FROM products WHERE name = ? COLLATE NOCASE', (value,)).fetchone()


def _order_by_id(connection, order_id):
    row = connection.execute('SELECT * FROM orders WHERE id = ?', (order_id,)).fetchone()
    return serialize_order(connection, row) if row else None


@orders_bp.post('/orders')
def create_order():
    try:
        payload = _validate_order_payload(request.get_json(silent=True))
    except OrderRequestError as error:
        return jsonify({'error': error.code, 'message': error.message}), error.status_code

    idempotency_key = request.headers.get('Idempotency-Key', '').strip() or None
    if idempotency_key and len(idempotency_key) > 200:
        return jsonify({'error': 'invalid_idempotency_key', 'message': 'Idempotency-Key cannot exceed 200 characters.'}), 400

    connection = get_db()
    try:
        connection.execute('BEGIN IMMEDIATE')
        if idempotency_key:
            existing = connection.execute('SELECT id FROM orders WHERE idempotency_key = ?', (idempotency_key,)).fetchone()
            if existing:
                order = _order_by_id(connection, existing['id'])
                connection.commit()
                return jsonify({'order': order, 'replayed': True}), 200

        resolved_items = []
        subtotal = 0.0
        for key, quantity in payload['quantities'].items():
            product = _get_product(connection, key)
            if product is None:
                raise OrderRequestError('product_not_found', f'Product {key[1]} was not found.', 404)
            if product['stock_quantity'] < quantity:
                raise OrderRequestError(
                    'insufficient_stock',
                    f"{product['name']} has only {product['stock_quantity']} item(s) available.",
                    409,
                )
            resolved_items.append((product, quantity))
            subtotal += product['price'] * quantity

        for product, quantity in resolved_items:
            updated = connection.execute(
                'UPDATE products SET stock_quantity = stock_quantity - ?, updated_at = ?'
                ' WHERE id = ? AND stock_quantity >= ?',
                (quantity, datetime.now(timezone.utc).isoformat(), product['id'], quantity),
            )
            if updated.rowcount != 1:
                raise OrderRequestError('insufficient_stock', f"{product['name']} is no longer available in that quantity.", 409)

        delivery_fee = 0.0 if subtotal >= current_app.config['FREE_DELIVERY_THRESHOLD'] else current_app.config['DELIVERY_FEE']
        total_amount = round(subtotal + delivery_fee, 2)
        order_id = f"SG-{datetime.now(timezone.utc).year}-{uuid.uuid4().hex[:12].upper()}"
        now = datetime.now(timezone.utc).isoformat()
        connection.execute(
            'INSERT INTO orders (id, idempotency_key, customer_email, customer_name, phone, delivery_address,'
            ' delivery_instructions, delivery_date, subtotal, delivery_charge, total_amount, payment_method,'
            ' payment_status, status, created_at, updated_at)'
            ' VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            (order_id, idempotency_key, payload['customer_email'], payload['customer_name'], payload['phone'],
             json.dumps(payload['delivery_address']), payload['delivery_instructions'], payload['delivery_date'],
             round(subtotal, 2), delivery_fee, total_amount, payload['payment_method'], 'Pay on delivery',
             'Order Placed', now, now),
        )
        for product, quantity in resolved_items:
            connection.execute(
                'INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (?, ?, ?, ?, ?)',
                (order_id, product['id'], product['name'], product['price'], quantity),
            )
        order = _order_by_id(connection, order_id)
        connection.commit()
        return jsonify({'order': order, 'replayed': False}), 201
    except OrderRequestError as error:
        connection.rollback()
        return jsonify({'error': error.code, 'message': error.message}), error.status_code
    except sqlite3.IntegrityError:
        connection.rollback()
        return jsonify({'error': 'order_conflict', 'message': 'The order could not be saved due to a data conflict.'}), 409
    except sqlite3.Error:
        connection.rollback()
        return jsonify({'error': 'database_error', 'message': 'The order could not be completed.'}), 500


def cancel_order_transaction(connection, order_id, customer_email=None):
    connection.execute('BEGIN IMMEDIATE')
    try:
        order = connection.execute('SELECT * FROM orders WHERE id = ?', (order_id,)).fetchone()
        if order is None:
            raise OrderRequestError('order_not_found', 'Order was not found.', 404)
        if customer_email and order['customer_email'].lower() != customer_email.lower():
            raise OrderRequestError('order_not_found', 'Order was not found.', 404)
        if order['status'] == 'Cancelled':
            connection.commit()
            return _order_by_id(connection, order_id), True
        if order['status'] not in CANCELLABLE_STATUSES:
            raise OrderRequestError('order_not_cancellable', 'This order can no longer be cancelled.', 409)
        if order['payment_status'].lower() in {'paid', 'payment successful', 'succeeded', 'captured'}:
            raise OrderRequestError('refund_required', 'A paid order must be refunded before cancellation.', 409)

        items = connection.execute('SELECT product_id, quantity FROM order_items WHERE order_id = ?', (order_id,)).fetchall()
        for item in items:
            connection.execute(
                'UPDATE products SET stock_quantity = stock_quantity + ?, updated_at = ? WHERE id = ?',
                (item['quantity'], datetime.now(timezone.utc).isoformat(), item['product_id']),
            )
        connection.execute(
            "UPDATE orders SET status = 'Cancelled', updated_at = ? WHERE id = ?",
            (datetime.now(timezone.utc).isoformat(), order_id),
        )
        updated_order = _order_by_id(connection, order_id)
        connection.commit()
        return updated_order, False
    except OrderRequestError:
        connection.rollback()
        raise
    except sqlite3.Error:
        connection.rollback()
        raise


@orders_bp.post('/orders/<order_id>/cancel')
def cancel_customer_order(order_id):
    payload = request.get_json(silent=True) or {}
    customer_email = payload.get('customer_email')
    if not isinstance(customer_email, str) or not customer_email.strip():
        return jsonify({'error': 'customer_email_required', 'message': 'customer_email is required.'}), 400
    try:
        order, already_cancelled = cancel_order_transaction(get_db(), order_id, customer_email.strip())
        return jsonify({'order': order, 'already_cancelled': already_cancelled})
    except OrderRequestError as error:
        return jsonify({'error': error.code, 'message': error.message}), error.status_code
    except sqlite3.Error:
        return jsonify({'error': 'database_error', 'message': 'The order could not be cancelled.'}), 500
