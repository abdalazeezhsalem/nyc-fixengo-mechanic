from django.urls import path

from .views.customer_views import CustomerListView

urlpatterns = [
    path("", CustomerListView.as_view(), name="customer-list"),
]
