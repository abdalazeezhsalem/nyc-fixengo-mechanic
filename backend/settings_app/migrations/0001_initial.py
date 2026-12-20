from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="BusinessSettings",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("business_name", models.CharField(default="NYC Mobile Mechanic", max_length=150)),
                ("slogan", models.CharField(default="WE COME TO YOU.", max_length=150)),
                ("phone_display", models.CharField(default="(212) 555-0199 [Placeholder]", max_length=100)),
                ("phone_href", models.CharField(default="+12125550199", max_length=50)),
                ("whatsapp_number", models.CharField(default="12125550199", max_length=30)),
                ("email", models.EmailField(default="bookings@your-domain.example", max_length=254)),
                ("hours_display", models.CharField(default="Mon–Sat · 8:00 AM – 7:00 PM [Editable]", max_length=150)),
                ("base_location", models.CharField(default="Brooklyn, NY (Mobile Dispatch)", max_length=150)),
                ("dispatch_note", models.TextField(default="Service availability depends on safe curbside or driveway access and local parking regulations.")),
                ("mechanic_name_placeholder", models.CharField(default="[Mechanic Name — Editable in Settings]", max_length=150)),
                ("mechanic_bio_placeholder", models.TextField(default="Replace this profile text with your independent mechanic background, years of hands-on experience, specialty makes, and the types of mobile repairs you perform across New York City. No invented credentials or ratings are displayed here.")),
            ],
            options={
                "verbose_name": "Business Settings",
                "verbose_name_plural": "Business Settings",
            },
        ),
        migrations.CreateModel(
            name="Testimonial",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("author_name", models.CharField(max_length=120)),
                ("borough", models.CharField(max_length=80)),
                ("vehicle_label", models.CharField(max_length=120)),
                ("comment", models.TextField()),
                ("is_published", models.BooleanField(default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={
                "ordering": ["-created_at"],
            },
        ),
    ]
