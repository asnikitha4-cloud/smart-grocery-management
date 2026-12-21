import math
import sqlite3
import uuid
from datetime import datetime, timezone

from flask import Blueprint, current_app, jsonify, request

from app.database import get_db
from app.models.product import serialize_product
from app.routes.auth import require_admin


products_bp = Blueprint('products', __name__)
PRODUCT_FIELDS = {'name', 'category', 'price', 'unit', 'image', 'stock_quantity', 'low_stock_threshold'}


def _validate_product_payload(payload, partial=False):
	if not isinstance(payload, dict):
		return None, ('invalid_body', 'Request body must be a JSON object.', 400)
	if not partial:
		missing = [field for field in ('name', 'category', 'price', 'unit') if field not in payload]
		if missing:
			return None, ('missing_fields', f"Missing required fields: {', '.join(missing)}.", 400)

	product = {key: payload[key] for key in PRODUCT_FIELDS if key in payload}
	if 'name' in product and (not isinstance(product['name'], str) or not product['name'].strip()):
		return None, ('invalid_name', 'Product name is required.', 400)
	if 'category' in product and (not isinstance(product['category'], str) or not product['category'].strip()):
		return None, ('invalid_category', 'Product category is required.', 400)
	if 'unit' in product and (not isinstance(product['unit'], str) or not product['unit'].strip()):
		return None, ('invalid_unit', 'Product unit is required.', 400)
	if 'image' in product and not isinstance(product['image'], str):
		return None, ('invalid_image', 'Product image must be a string.', 400)

	if 'price' in product:
		try:
			price = float(product['price'])
		except (TypeError, ValueError):
			return None, ('invalid_price', 'Price must be a non-negative number.', 400)
		if not math.isfinite(price) or price < 0:
			return None, ('invalid_price', 'Price must be a non-negative number.', 400)
		product['price'] = price

	for field, default in (('stock_quantity', 0), ('low_stock_threshold', 5)):
		if field in product:
			value = product[field]
			if isinstance(value, bool) or not isinstance(value, int) or value < 0:
				return None, ('invalid_stock', f'{field} must be a non-negative integer.', 400)
		elif not partial:
			product[field] = default

	for field in ('name', 'category', 'unit'):
		if field in product:
			product[field] = product[field].strip()
	return product, None


@products_bp.get('/products')
def list_products():
	connection = get_db()
	rows = connection.execute('SELECT * FROM products ORDER BY category, name').fetchall()
	return jsonify([serialize_product(row) for row in rows])


@products_bp.get('/admin/inventory')
@require_admin
def list_inventory():
	connection = get_db()
	rows = connection.execute('SELECT * FROM products ORDER BY category, name').fetchall()
	return jsonify([serialize_product(row) for row in rows])


@products_bp.post('/admin/products')
@require_admin
def create_product():
	payload, error = _validate_product_payload(request.get_json(silent=True))
	if error:
		code, message, status = error
		return jsonify({'error': code, 'message': message}), status

	product_id = str(uuid.uuid4())
	now = datetime.now(timezone.utc).isoformat()
	connection = get_db()
	try:
		connection.execute(
			'INSERT INTO products (id, name, category, price, unit, image, stock_quantity, low_stock_threshold, created_at, updated_at)'
			' VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
			(product_id, payload['name'], payload['category'], payload['price'], payload['unit'], payload.get('image', ''), payload['stock_quantity'], payload['low_stock_threshold'], now, now),
		)
	except sqlite3.IntegrityError:
		return jsonify({'error': 'product_exists', 'message': 'A product with this name already exists.'}), 409

	row = connection.execute('SELECT * FROM products WHERE id = ?', (product_id,)).fetchone()
	return jsonify(serialize_product(row)), 201


@products_bp.patch('/admin/inventory/<product_id>')
@require_admin
def update_stock(product_id):
	payload = request.get_json(silent=True)
	if not isinstance(payload, dict):
		return jsonify({'error': 'invalid_body', 'message': 'Request body must be a JSON object.'}), 400
	stock_quantity = payload.get('stock_quantity')
	if isinstance(stock_quantity, bool) or not isinstance(stock_quantity, int) or stock_quantity < 0:
		return jsonify({'error': 'invalid_stock', 'message': 'stock_quantity must be a non-negative integer.'}), 400

	connection = get_db()
	connection.execute('BEGIN IMMEDIATE')
	try:
		cursor = connection.execute(
			'UPDATE products SET stock_quantity = ?, updated_at = ? WHERE id = ?',
			(stock_quantity, datetime.now(timezone.utc).isoformat(), product_id),
		)
		if cursor.rowcount == 0:
			connection.rollback()
			return jsonify({'error': 'product_not_found', 'message': 'Product not found.'}), 404
		row = connection.execute('SELECT * FROM products WHERE id = ?', (product_id,)).fetchone()
		connection.commit()
	except sqlite3.Error:
		connection.rollback()
		return jsonify({'error': 'database_error', 'message': 'Stock update could not be completed.'}), 500
	return jsonify(serialize_product(row))


@products_bp.patch('/admin/products/<product_id>')
@require_admin
def update_product(product_id):
	payload, error = _validate_product_payload(request.get_json(silent=True), partial=True)
	if error:
		code, message, status = error
		return jsonify({'error': code, 'message': message}), status
	if not payload:
		return jsonify({'error': 'empty_update', 'message': 'Provide at least one product field to update.'}), 400

	connection = get_db()
	updates = ', '.join(f'{field} = ?' for field in payload)
	values = [*payload.values(), datetime.now(timezone.utc).isoformat(), product_id]
	try:
		cursor = connection.execute(f'UPDATE products SET {updates}, updated_at = ? WHERE id = ?', values)
	except sqlite3.IntegrityError:
		return jsonify({'error': 'product_exists', 'message': 'A product with this name already exists.'}), 409
	if cursor.rowcount == 0:
		return jsonify({'error': 'product_not_found', 'message': 'Product not found.'}), 404
	row = connection.execute('SELECT * FROM products WHERE id = ?', (product_id,)).fetchone()
	return jsonify(serialize_product(row))


@products_bp.delete('/admin/products/<product_id>')
@require_admin
def delete_product(product_id):
	connection = get_db()
	try:
		cursor = connection.execute('DELETE FROM products WHERE id = ?', (product_id,))
	except sqlite3.IntegrityError:
		return jsonify({'error': 'product_has_orders', 'message': 'Products referenced by orders cannot be deleted.'}), 409
	if cursor.rowcount == 0:
		return jsonify({'error': 'product_not_found', 'message': 'Product not found.'}), 404
	return '', 204
