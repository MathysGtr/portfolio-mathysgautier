update storage.objects
set metadata = jsonb_set(coalesce(metadata,'{}'::jsonb), '{mimetype}', '"video/mp4"')
where bucket_id = 'article-images' and name like '%.mp4';