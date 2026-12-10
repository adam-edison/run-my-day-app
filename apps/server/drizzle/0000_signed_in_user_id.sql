CREATE FUNCTION signed_in_user_id() RETURNS uuid
	LANGUAGE sql
	STABLE
	RETURN nullif(current_setting('app.user_id', true), '')::uuid;
