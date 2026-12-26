from django.db import models


class BookingIdempotencyRecord(models.Model):
    """Stores a SHA-256 request hash keyed by client Idempotency-Key for safe retries."""

    key = models.CharField(max_length=128, unique=True)
    request_hash = models.CharField(max_length=64)
    booking = models.OneToOneField(
        "bookings.Booking",
        on_delete=models.CASCADE,
        related_name="idempotency_record",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.key} -> {self.booking.reference_code}"
