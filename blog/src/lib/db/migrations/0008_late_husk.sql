-- 加外键前先清理孤儿评论（指向已不存在的 post），否则 ADD CONSTRAINT 会失败。
-- 这是历史遗留：此前 comment.post_id 无 FK，删文章后评论成孤儿。
DELETE FROM "comment" WHERE "post_id" NOT IN (SELECT "id" FROM "post");

ALTER TABLE "comment" ADD CONSTRAINT "comment_post_id_post_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."post"("id") ON DELETE cascade ON UPDATE no action;