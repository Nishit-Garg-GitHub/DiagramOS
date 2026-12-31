import os
import time
from collections import defaultdict, deque
from threading import Lock


class UsageLimits:
    def __init__(self) -> None:
        self.lock = Lock()
        self.minute_requests: dict[str, deque[float]] = defaultdict(deque)
        self.day_calls: dict[str, tuple[str, int]] = {}
        self.global_day_calls: tuple[str, int] = (self._day(), 0)
        self.minute = max(1, int(os.getenv("DEMO_REQUESTS_PER_MINUTE", "6")))
        self.daily = max(1, int(os.getenv("DEMO_DAILY_LIMIT", "100")))
        self.global_daily = max(1, int(os.getenv("DEMO_GLOBAL_DAILY_LIMIT", "500")))

    @staticmethod
    def _day() -> str:
        return time.strftime("%Y-%m-%d", time.gmtime())

    def check(self, client: str) -> str | None:
        now = time.monotonic()
        day = self._day()
        with self.lock:
            global_day, global_count = self.global_day_calls
            if global_day != day:
                global_day, global_count = day, 0
            if global_count >= self.global_daily:
                self.global_day_calls = (global_day, global_count)
                return "The public demo's global daily usage limit has been reached."

            bucket = self.minute_requests[client]
            while bucket and now - bucket[0] > 60:
                bucket.popleft()
            if len(bucket) >= self.minute:
                return "Demo limit reached. Wait a minute before retrying."
            bucket.append(now)

            current_day, count = self.day_calls.get(client, (day, 0))
            if current_day != day:
                current_day, count = day, 0
            if count >= self.daily:
                return "This demo's daily usage limit has been reached."
            self.day_calls[client] = (current_day, count + 1)
            self.global_day_calls = (global_day, global_count + 1)
        return None


limits = UsageLimits()
