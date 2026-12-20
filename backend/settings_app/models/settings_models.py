from django.db import models


class BusinessSettings(models.Model):
    business_name = models.CharField(max_length=150, default="NYC Mobile Mechanic")
    slogan = models.CharField(max_length=150, default="WE COME TO YOU.")
    phone_display = models.CharField(max_length=100, default="(212) 555-0199 [Placeholder]")
    phone_href = models.CharField(max_length=50, default="+12125550199")
    whatsapp_number = models.CharField(max_length=30, default="12125550199")
    email = models.EmailField(default="bookings@your-domain.example")
    hours_display = models.CharField(
        max_length=150,
        default="Mon–Sat · 8:00 AM – 7:00 PM [Editable]",
    )
    base_location = models.CharField(
        max_length=150,
        default="Brooklyn, NY (Mobile Dispatch)",
    )
    dispatch_note = models.TextField(
        default=(
            "Service availability depends on safe curbside or driveway access "
            "and local parking regulations."
        )
    )
    mechanic_name_placeholder = models.CharField(
        max_length=150,
        default="[Mechanic Name — Editable in Settings]",
    )
    mechanic_bio_placeholder = models.TextField(
        default=(
            "Replace this profile text with your independent mechanic background, "
            "years of hands-on experience, specialty makes, and the types of mobile "
            "repairs you perform across New York City. No invented credentials or "
            "ratings are displayed here."
        )
    )

    class Meta:
        verbose_name = "Business Settings"
        verbose_name_plural = "Business Settings"

    @classmethod
    def get_singleton(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def __str__(self):
        return self.business_name


class Testimonial(models.Model):
    author_name = models.CharField(max_length=120)
    borough = models.CharField(max_length=80)
    vehicle_label = models.CharField(max_length=120)
    comment = models.TextField()
    is_published = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.author_name} ({self.borough})"
