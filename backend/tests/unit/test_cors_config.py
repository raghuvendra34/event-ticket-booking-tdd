from app.core.config import Settings


def test_cors_origin_list_splits_and_strips_trailing_slashes():
    cfg = Settings(cors_origins="http://localhost:5173/, https://event-ticket-booking-tdd.vercel.app/ , ")
    assert cfg.cors_origin_list == ["http://localhost:5173", "https://event-ticket-booking-tdd.vercel.app"]
