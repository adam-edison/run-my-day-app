# Accounts

A server can require an invitation code. You then need a valid code to create an account.

- Several people can use the same code.
- You can add a code, make it invalid, or make it valid again. The server uses the change at the next request.
- A code matters only when you create an account. You never need a code to sign in, also after your code became invalid.
- Capital letters in a code do not matter. Spaces before or after the code do not matter either.
- A code can have only letters, numbers, and hyphens.
- Two codes cannot differ only in capital letters.
- Each account remembers the code that created it. A code that an account used cannot be deleted.
- An email can have only one account. When you enter an email that already has an account, the page says so, also when your code is not valid.
- A server that does not require a code ignores every code. The accounts that it creates remember no code.

```text
The codes on the server: ABC123 is valid, OLD-1 is not valid

you enter...
  "ABC123"    -> your account is created
  "abc123"    -> your account is created
  " ABC123 "  -> your account is created
  "OLD-1"     -> no account is created
  "XYZ"       -> no account is created
  nothing     -> no account is created
```

```text
Mon  Ada creates an account with ABC123
Tue  ABC123 becomes invalid
     Ada signs in             -> Ada sees the app
     Ben enters ABC123        -> no account is created
Wed  ABC123 becomes valid again
     Ben enters ABC123        -> the account of Ben is created
```
