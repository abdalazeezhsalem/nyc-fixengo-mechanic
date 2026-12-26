from django.urls import path

from .views.user_views import (
    CurrentUserView,
    CustomerLoginView,
    CustomerRegisterView,
    FacebookLoginView,
    GoogleLoginView,
    LogoutView,
    MechanicLoginView,
    PublicTokenRefreshView,
)

urlpatterns = [
    path("token/", MechanicLoginView.as_view(), name="token-obtain"),
    # Deprecated alias retained for backwards compatibility.
    path("login/", MechanicLoginView.as_view(), name="mechanic-login"),
    path("token/refresh/", PublicTokenRefreshView.as_view(), name="token-refresh"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("register/", CustomerRegisterView.as_view(), name="customer-register"),
    path("customer/login/", CustomerLoginView.as_view(), name="customer-login"),
    path("social/google/", GoogleLoginView.as_view(), name="social-google"),
    path("social/facebook/", FacebookLoginView.as_view(), name="social-facebook"),
    path("me/", CurrentUserView.as_view(), name="current-user"),
]