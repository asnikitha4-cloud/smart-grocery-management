from datetime import datetime, timezone

from flask import Blueprint, jsonify, request

from app.database import get_db
from app.models.order import serialize_order
from app.routes.auth import require_admin
from app.routes.orders import CANCELLABLE_STATUSES, OrderRequestError, cancel_order_transaction


admin_bp = Blueprint('admin', __name__)
ADMIN_ORDER_STATUSES = {'Pending', 'Confirmed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'}


@admin_bp.get('/orders')
@require_admin
def list_orders():
	connection = get_db()
	rows = connection.execute('SELECT * FROM orders ORDER BY created_at DESC').fetchall()
	return jsonify([serialize_order(connection, row) for row in rows])


@admin_bp.patch('/orders/<order_id>/status')
@require_admin
def update_order_status(order_id):
	payload = request.get_json(silent=True)
	status = payload.get('status') if isinstance(payload, dict) else None
	if status not in ADMIN_ORDER_STATUSES:
		return jsonify({'error': 'invalid_status', 'message': 'A valid order status is required.'}), 400

	connection = get_db()
	if status == 'Cancelled':
		try:
			order, already_cancelled = cancel_order_transaction(connection, order_id)
			return jsonify({'order': order, 'already_cancelled': already_cancelled})
		except OrderRequestError as error:
			return jsonify({'error': error.code, 'message': error.message}), error.status_code

	order = connection.execute('SELECT * FROM orders WHERE id = ?', (order_id,)).fetchone()
	if order is None:
		return jsonify({'error': 'order_not_found', 'message': 'Order was not found.'}), 404
	if order['status'] == 'Cancelled':
		return jsonify({'error': 'order_cancelled', 'message': 'Cancelled orders cannot be reopened.'}), 409
	connection.execute('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?', (status, datetime.now(timezone.utc).isoformat(), order_id))
	updated = connection.execute('SELECT * FROM orders WHERE id = ?', (order_id,)).fetchone()
	return jsonify({'order': serialize_order(connection, updated)})
