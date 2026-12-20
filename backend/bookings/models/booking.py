import re

from django.conf import settings
from django.db import IntegrityError, models, transaction


class Booking(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        CONFIRMED = "CONFIRMED", "Confirmed"
        ON_THE_WAY = "ON_THE_WAY", "On The Way"
        IN_PROGRESS = "IN_PROGRESS", "In Progress"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"

    ALLOWED_TRANSITIONS = {
        Status.PENDING: {Status.CONFIRMED, Status.CANCELLED},
        Status.CONFIRMED: {Status.ON_THE_WAY, Status.CANCELLED},
        Status.ON_THE_WAY: {Status.IN_PROGRESS, Status.CANCELLED},
        Status.IN_PROGRESS: {Status.COMPLETED, Status.CANCELLED},
        Status.COMPLETED: set(),
        Status.CANCELLED: set(),
    }

    reference_code = models.CharField(
        max_length=20,
        unique=True,
        editable=False,
    )

    # Customer Information
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="bookings",
    )
    customer_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20)

    # Vehicle Information
    vehicle_make = models.CharField(max_length=100)
    vehicle_model = models.CharField(max_length=100)
    vehicle_year = models.PositiveSmallIntegerField()

    # Service Information
    service = models.ForeignKey(
        "services.Service",
        on_delete=models.PROTECT,
        related_name="bookings",
    )
    problem_description = models.TextField(blank=True)

    # Appointment Information
    service_address = models.CharField(max_length=255)
    zip_code = models.CharField(max_length=15)
    preferred_date = models.DateField()
    preferred_time = models.TimeField()

    # Booking Status & Internal Notes
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )
    admin_notes = models.TextField(blank=True, default="")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def can_transition_to(self, new_status: str) -> bool:
        return new_status in self.ALLOWED_TRANSITIONS.get(self.status, set())

    @classmethod
    def _next_reference_code(cls) -> str:
        max_number = 1000
        for code in cls.objects.filter(reference_code__startswith="NYC-").values_list(
            "reference_code", flat=True
        ):
            match = re.fullmatch(r"NYC-(\d+)", code)
            if match:
                number = int(match.group(1))
                if number > max_number:
                    max_number = number
        return f"NYC-{max_number + 1}"

    def save(self, *args, **kwargs):
        if not self.reference_code and self._state.adding:
            max_attempts = 10
            for attempt in range(max_attempts):
                candidate = self._next_reference_code()
                self.reference_code = candidate
                try:
                    with transaction.atomic():
                        return super().save(*args, **kwargs)
                except IntegrityError:
                    self.reference_code = ""
                    if attempt == max_attempts - 1 or not type(self).objects.filter(
                        reference_code=candidate
                    ).exists():
                        raise
            raise RuntimeError("Failed to allocate a unique booking reference code.")
        return super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.reference_code} - {self.customer_name} - {self.service.name}"