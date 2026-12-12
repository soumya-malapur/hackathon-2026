require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(cors());
app.use(express.json());
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);

// send back the data or the error
const send = (res, { data, error }) =>
    error ? res.status(500).json({ error: error.message }) : res.json(data);

const list = (table) => async (req, res) =>
    send(res, await supabase.from(table).select('*'));

const add = (table) => async (req, res) =>
    send(res, await supabase.from(table).insert(req.body).select().single());

app.get('/api/shelters', list('shelters'));
app.post('/api/shelters', add('shelters'));

app.get('/api/sos', list('sos_requests'));
app.post('/api/sos', add('sos_requests'));
app.patch('/api/sos/:id/rescued', async (req, res) =>
    send(res, await supabase.from('sos_requests')
        .update({ status: 'rescued' }).eq('id', req.params.id).select().single()));

app.get('/api/hazards', list('hazard_reports'));
app.post('/api/hazards', add('hazard_reports'));

app.listen(5001, () => console.log('NEW server running on port 5001'));
