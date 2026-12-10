\set ON_ERROR_STOP on
\getenv app_user DATABASE_APP_USER
\getenv app_password DATABASE_APP_PASSWORD
\getenv auth_user DATABASE_AUTH_USER
\getenv auth_password DATABASE_AUTH_PASSWORD
\getenv database_name POSTGRES_DB

CREATE ROLE :"app_user" LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD :'app_password';
GRANT CONNECT ON DATABASE :"database_name" TO :"app_user";
GRANT USAGE ON SCHEMA public TO :"app_user";

CREATE ROLE :"auth_user" LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE BYPASSRLS PASSWORD :'auth_password';
GRANT CONNECT ON DATABASE :"database_name" TO :"auth_user";
GRANT USAGE ON SCHEMA public TO :"auth_user";
