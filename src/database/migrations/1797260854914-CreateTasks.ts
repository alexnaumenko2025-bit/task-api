import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTasks1797260854914 implements MigrationInterface {
  name = 'CreateTasks1797260854914';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."task_status" AS ENUM('todo', 'in_progress', 'done')`,
    );
    await queryRunner.query(
      `CREATE TABLE "tasks" ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL, "owner_id" text NOT NULL, "title" character varying(255) NOT NULL, "description" text, "status" "public"."task_status" NOT NULL DEFAULT 'todo', "created_at" TIMESTAMP(3) WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP(3) WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "pk_tasks" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_tasks_owner_created_id" ON "tasks"  ("owner_id", "created_at", "id") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."idx_tasks_owner_created_id"`);
    await queryRunner.query(`DROP TABLE "tasks"`);
    await queryRunner.query(`DROP TYPE "public"."task_status"`);
  }
}
