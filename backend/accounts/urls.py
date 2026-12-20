from django.urls import path

from .views.user_views import (
    MechanicLoginView,
    CustomerRegisterView
)

from .views.user_views import (
    MechanicLoginView,
    CustomerRegisterView,
    CustomerLoginView
)

urlpatterns = [
    path("login/", MechanicLoginView.as_view(), name="mechanic-login"),
    path("register/", CustomerRegisterView.as_view(), name="customer-register"),
    path("customer/login/", CustomerLoginView.as_view(), name="customer-login"),
]