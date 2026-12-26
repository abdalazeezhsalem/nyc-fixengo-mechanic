import re

from django.conf import settings
from django.db import IntegrityError, NotSupportedError, connection, models, transaction

REFERENCE_CODE_SEQUENCE = "booking_reference_code_seq"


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
        indexes = [
            models.Index(
                fields=["status", "preferred_date"],
                name="booking_status_date_idx",
            ),
            models.Index(
                fields=["-preferred_date", "-id"],
                name="booking_pref_date_id_idx",
            ),
            models.Index(
                fields=["-created_at"],
                name="booking_created_at_idx",
            ),
        ]

    def can_transition_to(self, new_status: str) -> bool:
        return new_status in self.ALLOWED_TRANSITIONS.get(self.status, set())

    @classmethod
    def _next_reference_code_postgres(cls) -> str:
        with connection.cursor() as cursor:
            cursor.execute("SELECT nextval(%s)", [REFERENCE_CODE_SEQUENCE])
            next_number = cursor.fetchone()[0]
        return f"NYC-{next_number}"

    @classmethod
    def _next_reference_code_sqlite(cls) -> str:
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

    @classmethod
    def _next_reference_code(cls) -> str:
        if connection.vendor == "postgresql":
            return cls._next_reference_code_postgres()
        if connection.vendor == "sqlite":
            return cls._next_reference_code_sqlite()
        raise NotSupportedError(
            f"Automatic booking reference code generation is not supported on '{connection.vendor}'."
        )

    @classmethod
    def _is_reference_code_unique_violation(
        cls, exc: IntegrityError, candidate: str
    ) -> bool:
        cause = exc.__cause__
        pgcode = getattr(cause, "sqlstate", None) or getattr(cause, "pgcode", None)
        if pgcode is not None:
            if pgcode != "23505":
                return False
            diag = getattr(cause, "diag", None)
            column_name = getattr(diag, "column_name", None)
            constraint_name = getattr(diag, "constraint_name", None)
            if column_name == "reference_code":
                return True
            if isinstance(constraint_name, str) and constraint_name:
                return "reference_code" in constraint_name
            return cls.objects.filter(reference_code=candidate).exists()

        message = str(exc).lower()
        if "not null constraint failed" in message or "foreign key constraint failed" in message:
            return False
        if "unique constraint failed" in message:
            return "reference_code" in message

        return cls.objects.filter(reference_code=candidate).exists()

    def save(self, *args, **kwargs):
        if not self.reference_code and self._state.adding:
            max_attempts = 5
            for attempt in range(max_attempts):
                candidate = self._next_reference_code()
                self.reference_code = candidate
                try:
                    with transaction.atomic():
                        return super().save(*args, **kwargs)
                except IntegrityError as exc:
                    self.reference_code = ""
                    if (
                        attempt == max_attempts - 1
                        or not self._is_reference_code_unique_violation(exc, candidate)
                    ):
                        raise
            raise RuntimeError("Failed to allocate a unique booking reference code.")
        return super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.reference_code} - {self.customer_name} - {self.service.name}"