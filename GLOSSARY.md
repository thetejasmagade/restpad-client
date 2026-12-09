# RestPad Client

The web app where people sign up, sign in and build their APIs on RestPad.

## Language

**Password Reset**:
A signed-out user replacing a forgotten password by proving they own the account's email address.
_Avoid_: Password recovery, forgot password (except as the label users click)

**Password Change**:
A signed-in user replacing a password they still know. Distinct from a **Password Reset**, which never asks for the old password.
_Avoid_: Password update, password reset
