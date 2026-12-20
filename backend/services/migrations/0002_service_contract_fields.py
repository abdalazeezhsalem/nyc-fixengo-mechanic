from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("services", "0001_initial"),
    ]

    operations = [
        migrations.RenameField(
            model_name="service",
            old_name="description",
            new_name="short_description",
        ),
        migrations.AlterField(
            model_name="service",
            name="short_description",
            field=models.TextField(blank=True, default=""),
        ),
        migrations.AddField(
            model_name="service",
            name="category",
            field=models.CharField(blank=True, default="", max_length=100),
        ),
        migrations.AddField(
            model_name="service",
            name="estimated_duration",
            field=models.CharField(blank=True, default="", max_length=50),
        ),
        migrations.AddField(
            model_name="service",
            name="price_note",
            field=models.CharField(blank=True, default="", max_length=100),
        ),
        migrations.AddField(
            model_name="service",
            name="display_order",
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.RemoveField(
            model_name="service",
            name="base_price",
        ),
        migrations.AlterModelOptions(
            name="service",
            options={"ordering": ["display_order", "name"]},
        ),
    ]
