import { useEffect, useState } from 'react';
import { INDIA_STATES_AND_DISTRICTS, getDistrictsByStateId } from '../../backend/data/indiaLocations';
import type { DistrictOption, StateOption } from '../types';

export function useIndianStates() {
  const [states, setStates] = useState<StateOption[]>(() =>
    INDIA_STATES_AND_DISTRICTS.map(({ id, name, type }) => ({ id, name, type }))
  );

  useEffect(() => {
    let active = true;
    fetch('/api/locations/states')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.states) && data.states.length > 0) {
          setStates(data.states);
        }
      })
      .catch(() => {
        // Fallback dataset already loaded
      });
    return () => {
      active = false;
    };
  }, []);

  return states;
}

export function useDistrictsForState(stateId: string) {
  const [districts, setDistricts] = useState<DistrictOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!stateId) {
      setDistricts([]);
      return;
    }

    let active = true;
    setLoading(true);
    const fallback = getDistrictsByStateId(stateId);

    fetch(`/api/locations/districts/${encodeURIComponent(stateId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.districts) && data.districts.length > 0) {
          setDistricts(data.districts);
        } else {
          setDistricts(fallback);
        }
      })
      .catch(() => {
        if (active) setDistricts(fallback);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [stateId]);

  return { districts, loading };
}
