import unittest
from unittest.mock import patch

from app.limits import UsageLimits


class UsageLimitTests(unittest.TestCase):
    def test_per_client_minute_and_global_daily_limits(self):
        with patch.dict("os.environ", {
            "DEMO_REQUESTS_PER_MINUTE": "2",
            "DEMO_DAILY_LIMIT": "10",
            "DEMO_GLOBAL_DAILY_LIMIT": "3",
        }):
            usage = UsageLimits()
            self.assertIsNone(usage.check("client-a"))
            self.assertIsNone(usage.check("client-b"))
            self.assertIsNone(usage.check("client-c"))
            self.assertIsNotNone(usage.check("client-d"))
