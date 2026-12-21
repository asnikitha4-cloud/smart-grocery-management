
import tempfile
import threading
import sqlite3
import unittest
from pathlib import Path

from app import create_app


class InventoryConcurrencyTests(unittest.TestCase):

    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = str(Path(self.temp_dir.name) / "test_grocery.sqlite3")

        self.app = create_app({
            "TESTING": True,
            "DATABASE": self.db_path,
            "ADMIN_API_TOKEN": "test-admin-token",
            "DATABASE_TIMEOUT_SECONDS": 30,
        })

        self.client = self.app.test_client()

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_health_endpoint(self):
        response = self.client.get("/api/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["status"], "ok")

    def test_prevents_overselling_with_concurrent_orders(self):
        product_response = self.client.post(
            "/api/admin/products",
            headers={"Authorization": "Bearer test-admin-token"},
            json={
                "name": "Concurrency Test Apple",
                "category": "Fruits",
                "price": 10.0,
                "unit": "kg",
                "stock_quantity": 1,
                "low_stock_threshold": 5,
            },
        )

        self.assertEqual(product_response.status_code, 201)
        product_id = product_response.get_json()["id"]

        barrier = threading.Barrier(2)
        results = []
        errors = []
        lock = threading.Lock()

        def place_order(customer_number):
            try:
                client = self.app.test_client()

                payload = {
                    "customer_email": f"customer{customer_number}@example.com",
                    "customer_name": f"Customer {customer_number}",
                    "delivery_address": {"city": "Chennai"},
                    "items": [{"product_id": product_id, "quantity": 1}],
                    "payment_method": "Cash on Delivery",
                }

                barrier.wait(timeout=10)
                response = client.post("/api/orders", json=payload)

                with lock:
                    results.append(response.status_code)

            except Exception as error:
                with lock:
                    errors.append(str(error))

        thread1 = threading.Thread(target=place_order, args=(1,))
        thread2 = threading.Thread(target=place_order, args=(2,))

        thread1.start()
        thread2.start()

        thread1.join(timeout=15)
        thread2.join(timeout=15)

        self.assertFalse(thread1.is_alive())
        self.assertFalse(thread2.is_alive())
        self.assertEqual(errors, [])
        self.assertEqual(len(results), 2)

        self.assertEqual(results.count(201), 1)
        self.assertEqual(results.count(409), 1)

        connection = sqlite3.connect(self.db_path)

        stock = connection.execute(
            "SELECT stock_quantity FROM products WHERE id = ?",
            (product_id,),
        ).fetchone()[0]

        order_count = connection.execute(
            "SELECT COUNT(*) FROM orders"
        ).fetchone()[0]

        connection.close()

        self.assertEqual(stock, 0)
        self.assertEqual(order_count, 1)


if __name__ == "__main__":
    unittest.main()
