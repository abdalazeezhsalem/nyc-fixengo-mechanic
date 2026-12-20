from django.contrib.auth.models import AbstractUser, UserManager
from django.db import models
from django.db.models.functions import Lower


class CustomUserManager(UserManager):
    def create_user(self, username, email=None, password=None, **extra_fields):
        if not email or not str(email).strip():
            raise ValueError("Users must have an email address.")
        normalized_email = self.normalize_email(str(email).strip()).lower()
        return super().create_user(
            username=username,
            email=normalized_email,
            password=password,
            **extra_fields,
        )

    def create_superuser(self, username, email=None, password=None, **extra_fields):
        if not email or not str(email).strip():
            raise ValueError("Superusers must have an email address.")
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", self.model.Role.MECHANIC)

        if extra_fields.get("role") != self.model.Role.MECHANIC:
            raise ValueError("Superuser must have role=MECHANIC.")

        normalized_email = self.normalize_email(str(email).strip()).lower()
        return super().create_superuser(
            username=username,
            email=normalized_email,
            password=password,
            **extra_fields,
        )


class User(AbstractUser):
    class Role(models.TextChoices):
        CUSTOMER = "CUSTOMER", "Customer"
        MECHANIC = "MECHANIC", "Mechanic"

    email = models.EmailField("email address", max_length=254, blank=False)
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.CUSTOMER,
    )
    phone = models.CharField(max_length=20, blank=True)

    objects = CustomUserManager()

    class Meta(AbstractUser.Meta):
        constraints = [
            models.UniqueConstraint(
                Lower("email"),
                name="unique_user_email_ci",
            ),
        ]

    def save(self, *args, **kwargs):
        if self.email:
            self.email = self.email.strip().lower()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.username} - {self.role}"