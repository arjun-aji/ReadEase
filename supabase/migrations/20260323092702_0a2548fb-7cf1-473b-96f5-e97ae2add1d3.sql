-- Create rainfall_readings table for the automatic rain gauge system
CREATE TABLE public.rainfall_readings (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    rainfall NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.rainfall_readings ENABLE ROW LEVEL SECURITY;

-- Allow public read access (sensor data is not user-specific)
CREATE POLICY "Anyone can read rainfall readings"
    ON public.rainfall_readings
    FOR SELECT
    USING (true);

-- Allow inserts (for the rain gauge system to push data)
CREATE POLICY "Anyone can insert rainfall readings"
    ON public.rainfall_readings
    FOR INSERT
    WITH CHECK (true);

-- Index for efficient date-based queries
CREATE INDEX idx_rainfall_readings_created_at ON public.rainfall_readings (created_at DESC);