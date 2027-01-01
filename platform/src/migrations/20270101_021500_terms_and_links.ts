import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" ADD COLUMN "ebay_store_url" varchar;
  ALTER TABLE "settings_locales" ADD COLUMN "warranty_short" varchar;
  ALTER TABLE "settings_locales" ADD COLUMN "warranty_text" varchar;
  ALTER TABLE "settings_locales" ADD COLUMN "shipping_text" varchar;
  ALTER TABLE "settings_locales" ADD COLUMN "returns_text" varchar;
  ALTER TABLE "settings_locales" ADD COLUMN "faq_cost" varchar;
  ALTER TABLE "settings_locales" ADD COLUMN "faq_appointment" varchar;
  ALTER TABLE "settings_locales" ADD COLUMN "faq_languages" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" DROP COLUMN "ebay_store_url";
  ALTER TABLE "settings_locales" DROP COLUMN "warranty_short";
  ALTER TABLE "settings_locales" DROP COLUMN "warranty_text";
  ALTER TABLE "settings_locales" DROP COLUMN "shipping_text";
  ALTER TABLE "settings_locales" DROP COLUMN "returns_text";
  ALTER TABLE "settings_locales" DROP COLUMN "faq_cost";
  ALTER TABLE "settings_locales" DROP COLUMN "faq_appointment";
  ALTER TABLE "settings_locales" DROP COLUMN "faq_languages";`)
}
