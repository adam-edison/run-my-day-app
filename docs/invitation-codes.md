# Invitation codes

With invitation codes, only people who have a code can create an account on your server. You keep the codes in the database. Each change works right away, without a restart.

## Require a code

1. In `.env`, set `INVITATION_CODE_REQUIRED` to `true`.
2. Start the containers again.

   ```sh
   docker compose up --detach --wait
   ```

The page "Create an account" now has the field "Invitation code". People who already have an account sign in as before.

## Open the database

Run this command in your installation folder. It opens the database on a server that runs with Docker Compose.

```sh
docker compose exec postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

Type each command below into the database, with the `;` at its end. To leave the database, type `\q`.

## Add a code

```sql
INSERT INTO invitation_code (code) VALUES ('ABC123');
```

A code can have only letters, numbers, and hyphens. Capital letters do not matter, so "abc123" and "ABC123" are the same code.

## Share the link

Add `/create-account?code=` and the code to the address of your server. For example, send this link to your friends:

```text
https://my-machine.my-tailnet.ts.net/create-account?code=ABC123
```

Several people can use the same link.

## Make a code invalid

```sql
UPDATE invitation_code SET is_valid = false WHERE code = 'ABC123';
```

Nobody can create a new account with this code. The people who used it can still sign in.

To make the code valid again, set `is_valid` to `true`.

```sql
UPDATE invitation_code SET is_valid = true WHERE code = 'ABC123';
```

In these commands, write the code exactly as you added it. The database answers `UPDATE 1` when it found the code, and `UPDATE 0` when it did not.

## See the codes and who used them

```sql
SELECT code, is_valid, name, email
FROM invitation_code
LEFT JOIN "user" ON "user".invitation_code_id = invitation_code.id
ORDER BY code, email;
```

You cannot delete a code that an account used. Make it invalid instead.
