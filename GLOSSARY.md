# RestPad Client

The web app where people sign up, sign in and build their APIs on RestPad.

## Language

**Password Reset**:
A signed-out user replacing a forgotten password by proving they own the account's email address.
_Avoid_: Password recovery, forgot password (except as the label users click)

**Password Change**:
A signed-in user replacing a password they still know. Distinct from a **Password Reset**, which never asks for the old password.
_Avoid_: Password update, password reset

**Service**:
One product on the RestPad platform that a user runs under their account, such as Mock APIs or Cron Jobs. Planned: Object Storage, Load Balancer.
_Avoid_: Using "service" for a single Mock API

**Call**:
One request to a Mock API that passed its API Key and Allowed Domain checks. Counted per day in UTC; one answered with a 4xx or 5xx status is also an error. Refused requests are not calls.
_Avoid_: Hit, request (for refused ones)

**Plan**:
What a user's account allows: Free, Starter or Premium. Only the service's `users.plan` column decides it, never the Supabase user metadata.
_Avoid_: Tier, subscription (nothing is paid for yet)

**Mock API**:
A named, working API that a user generates from the **Columns** they chose. It starts with sample records and remembers the changes its callers make.
_Avoid_: Service, project, endpoint

**Cron Job**:
A URL that RestPad calls for its owner on a schedule they set, written as a cron expression in a time zone. Each call is a **Run**.
_Avoid_: Task, trigger, scheduled job

**Run**:
One call a **Cron Job** made, on schedule or by hand ("Run now"). It succeeded when a 2xx answer came back; anything else, no answer in 10 seconds or a redirect is a failed run.
_Avoid_: Execution, call (a **Call** is a request to a Mock API)

**Column**:
One titled, typed field that every record in a **Mock API** has.
_Avoid_: Field, property, attribute

**Allowed Domain**:
A website its owner permits to call a **Mock API**. `*` permits every website.
_Avoid_: Whitelisted domain, origin

**API Key**:
The secret a caller must present to use one particular **Mock API**. Each **Mock API** has exactly one, and regenerating it ends the old one.
_Avoid_: Token, access key
