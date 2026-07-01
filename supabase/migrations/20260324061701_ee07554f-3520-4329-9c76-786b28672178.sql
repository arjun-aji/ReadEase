
CREATE TABLE public.rain_reading (
  id bigserial NOT NULL,
  gauge_value numeric NOT NULL,
  place text NOT NULL,
  recorded_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT rain_reading_pkey PRIMARY KEY (id)
);

ALTER TABLE public.rain_reading ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access on rain_reading"
  ON public.rain_reading FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow public insert on rain_reading"
  ON public.rain_reading FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);
