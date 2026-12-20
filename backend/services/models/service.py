from django.db import models


class Service(models.Model):
    name = models.CharField(max_length=100, unique=True)
    category = models.CharField(max_length=100, blank=True, default="")
    short_description = models.TextField(blank=True, default="")
    estimated_duration = models.CharField(max_length=50, blank=True, default="")
    price_note = models.CharField(max_length=100, blank=True, default="")
    is_active = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["display_order", "name"]

    def __str__(self):
        return self.name