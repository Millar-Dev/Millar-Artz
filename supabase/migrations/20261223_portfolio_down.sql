-- Reverses 20261223_portfolio.sql. Removes the portfolio's selections,
-- statement and case-study text. Uploaded photographs and the PDF stay in
-- storage (under portfolio/) — nothing here deletes a file.
begin;
drop table if exists portfolio_projects;
drop table if exists portfolio_state;
commit;
