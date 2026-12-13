from datetime import date, datetime, time, timezone
from app.api.events import _to_utc


def test_to_utc_handles_date_boundaries_and_naive_datetime():
    assert _to_utc(date(2027, 1, 15)) == datetime(2027, 1, 15, 0, 0, tzinfo=timezone.utc)
    assert _to_utc(date(2027, 1, 15), end=True) == datetime.combine(date(2027, 1, 15), time.max, tzinfo=timezone.utc)
    assert _to_utc(datetime(2027, 1, 15, 12, 0)) == datetime(2027, 1, 15, 12, 0, tzinfo=timezone.utc)
