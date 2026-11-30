-- Backend Schema Updates for Verdant Messenger (FIX 14)
-- Apply these migrations in Supabase SQL Editor:

-- 1. Add invite_token column to groups table for Invite Link joining (/join/:token)
ALTER TABLE public.groups
  ADD COLUMN IF NOT EXISTS invite_token TEXT UNIQUE;

-- 2. Add is_starred column to messages table for Starred Messages (/settings/starred)
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS is_starred BOOLEAN NOT NULL DEFAULT false;

-- 3. RLS Policies for Group Invite Link reading & joining
DROP POLICY IF EXISTS "Anyone with invite token can read group info" ON public.groups;
CREATE POLICY "Anyone with invite token can read group info"
  ON public.groups
  FOR SELECT
  TO authenticated
  USING (
    invite_token IS NOT NULL
    OR EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = groups.id AND gm.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Authenticated users can join group via invite" ON public.group_members;
CREATE POLICY "Authenticated users can join group via invite"
  ON public.group_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.groups g
      WHERE g.id = group_members.group_id AND g.invite_token IS NOT NULL
    )
  );
