import { Router } from 'express';
import { getAllStates, getDistrictsByStateId } from '../data/indiaLocations.ts';

const router = Router();

router.get('/states', (_req, res) => {
  res.json({
    states: getAllStates(),
    source: 'official-india-census-dataset',
  });
});

router.get('/districts/:stateId', (req, res) => {
  const { stateId } = req.params;
  if (!stateId || stateId.trim().length < 2) {
    res.status(400).json({ error: 'Valid stateId is required.' });
    return;
  }
  const districts = getDistrictsByStateId(stateId);
  if (districts.length === 0) {
    res.status(404).json({ error: 'State not found.', districts: [] });
    return;
  }
  res.json({ stateId, districts });
});

export default router;
