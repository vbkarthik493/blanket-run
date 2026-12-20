import React, { useState } from 'react';
import { LocateFixed, LoaderCircle } from 'lucide-react';
import { GeoPoint } from '../types';

interface CurrentLocationButtonProps {
  onLocate: (coordinates: GeoPoint) => void;
  onError: (message: string) => void;
  className?: string;
}

export const CurrentLocationButton: React.FC<CurrentLocationButtonProps> = ({
  onLocate,
  onError,
  className = '',
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const locate = () => {
    if (!navigator.geolocation) {
      onError('Location access is not supported by this browser.');
      return;
    }

    setIsLoading(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setIsLoading(false);
        onLocate({ lat: coords.latitude, lng: coords.longitude });
      },
      (error) => {
        setIsLoading(false);
        onError(
          error.code === error.PERMISSION_DENIED
            ? 'Allow location access in your browser to use your current location.'
            : error.code === error.TIMEOUT
              ? 'Getting your location took too long. Please try again.'
              : 'Unable to get your current location.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  return (
    <button
      type="button"
      onClick={locate}
      disabled={isLoading}
      aria-label="Use my current location"
      title="Use my current location"
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E2D6CB] bg-white text-[#152033] transition-colors hover:bg-[#FFF5EC] disabled:cursor-wait disabled:opacity-60 ${className}`}
    >
      {isLoading
        ? <LoaderCircle className="h-4 w-4 animate-spin" />
        : <LocateFixed className="h-4 w-4" />}
    </button>
  );
};
