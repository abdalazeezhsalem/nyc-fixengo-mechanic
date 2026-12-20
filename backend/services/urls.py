from django.urls import path

from .views.service_views import ServiceDetailView, ServiceListCreateView

urlpatterns = [
    path("", ServiceListCreateView.as_view(), name="service-list-create"),
    path("<int:pk>/", ServiceDetailView.as_view(), name="service-detail"),
]