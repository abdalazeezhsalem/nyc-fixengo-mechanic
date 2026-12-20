from django.urls import path
from .views.service_views import ServiceListView

urlpatterns = [
    path("", ServiceListView.as_view(), name="service-list"),
]