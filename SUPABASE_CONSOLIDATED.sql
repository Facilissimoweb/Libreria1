-- LEGGO: migrazione completa e idempotente per Supabase
-- Eseguire una sola volta nell'SQL Editor del progetto Supabase.

-- 1. PROFILI
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'Lettore Silente',
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, username, role)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'username', ''), split_part(NEW.email, '@', 1), 'Nuovo Lettore'),
    CASE
      WHEN LOWER(NEW.email) = 'mariateresarogani@gmail.com' THEN 'Amministratore'
      ELSE 'Lettore Silente'
    END
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Profili visibili a tutti" ON public.profiles;
CREATE POLICY "Profili visibili a tutti"
ON public.profiles FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Proprietario puo modificare profilo" ON public.profiles;
CREATE POLICY "Proprietario puo modificare profilo"
ON public.profiles FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 2. LIBRI
CREATE TABLE IF NOT EXISTS public.books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  cover_url TEXT,
  file_url TEXT,
  external_url TEXT,
  category TEXT DEFAULT 'Romanzi',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(title, author)
);

ALTER TABLE public.books ADD COLUMN IF NOT EXISTS file_url TEXT;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS external_url TEXT;

ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Libri leggibili da tutti" ON public.books;
CREATE POLICY "Libri leggibili da tutti"
ON public.books FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Utenti autenticati possono inserire libri" ON public.books;
CREATE POLICY "Utenti autenticati possono inserire libri"
ON public.books FOR INSERT
TO authenticated
WITH CHECK (true);

-- 3. LETTURE
CREATE TABLE IF NOT EXISTS public.readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'Da Leggere',
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  last_page_read INTEGER DEFAULT 1,
  source_type TEXT NOT NULL DEFAULT 'external',
  file_path TEXT,
  external_url TEXT,
  UNIQUE(user_id, book_id)
);

ALTER TABLE public.readings ADD COLUMN IF NOT EXISTS note TEXT;
ALTER TABLE public.readings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE public.readings ADD COLUMN IF NOT EXISTS last_page_read INTEGER DEFAULT 1;
ALTER TABLE public.readings ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'external';
ALTER TABLE public.readings ADD COLUMN IF NOT EXISTS file_path TEXT;
ALTER TABLE public.readings ADD COLUMN IF NOT EXISTS external_url TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'readings_source_type_check'
  ) THEN
    ALTER TABLE public.readings
    ADD CONSTRAINT readings_source_type_check
    CHECK (source_type IN ('internal', 'external'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'readings_status_check'
  ) THEN
    ALTER TABLE public.readings
    ADD CONSTRAINT readings_status_check
    CHECK (status IN ('Da Leggere', 'Letti', 'Preferiti'));
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_reading_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_update_reading_timestamp ON public.readings;
CREATE TRIGGER tr_update_reading_timestamp
BEFORE UPDATE ON public.readings
FOR EACH ROW
EXECUTE FUNCTION public.update_reading_timestamp();

ALTER TABLE public.readings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Utente gestisce le proprie letture" ON public.readings;
CREATE POLICY "Utente gestisce le proprie letture"
ON public.readings FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 4. NOTE
CREATE TABLE IF NOT EXISTS public.notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id UUID REFERENCES public.books(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.notes ALTER COLUMN book_id DROP NOT NULL;

ALTER TABLE public.notes DROP CONSTRAINT IF EXISTS notes_book_id_fkey;
ALTER TABLE public.notes
ADD CONSTRAINT notes_book_id_fkey
FOREIGN KEY (book_id)
REFERENCES public.books(id)
ON DELETE SET NULL;

ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Utente gestisce le proprie note" ON public.notes;
CREATE POLICY "Utente gestisce le proprie note"
ON public.notes FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 5. SEGNALIBRI
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  position_seconds INTEGER,
  page_number INTEGER,
  text TEXT,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.bookmarks ADD COLUMN IF NOT EXISTS position_seconds INTEGER;
ALTER TABLE public.bookmarks ADD COLUMN IF NOT EXISTS page_number INTEGER;
ALTER TABLE public.bookmarks ADD COLUMN IF NOT EXISTS text TEXT;
ALTER TABLE public.bookmarks ADD COLUMN IF NOT EXISTS note TEXT;

ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Utente gestisce i propri segnalibri" ON public.bookmarks;
CREATE POLICY "Utente gestisce i propri segnalibri"
ON public.bookmarks FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Migra la vecchia colonna "time", se era stata usata.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'bookmarks'
      AND column_name = 'time'
  ) THEN
    EXECUTE 'UPDATE public.bookmarks SET position_seconds = ROUND("time") WHERE position_seconds IS NULL';
  END IF;
END;
$$;

-- 6. STORAGE PRIVATO
INSERT INTO storage.buckets (id, name, public)
VALUES ('library-files', 'library-files', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Lettura file personali" ON storage.objects;
CREATE POLICY "Lettura file personali"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'library-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Caricamento file personali" ON storage.objects;
CREATE POLICY "Caricamento file personali"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'library-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Cancellazione file personali" ON storage.objects;
CREATE POLICY "Cancellazione file personali"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'library-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- 7. PERMESSI
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.profiles TO anon, authenticated;
GRANT UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT ON TABLE public.books TO anon, authenticated;
GRANT INSERT ON TABLE public.books TO authenticated;
GRANT ALL ON TABLE public.readings TO authenticated;
GRANT ALL ON TABLE public.notes TO authenticated;
GRANT ALL ON TABLE public.bookmarks TO authenticated;
