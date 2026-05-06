import { Request, Response, NextFunction } from 'express';
import { getHistoryRecords, deleteHistoryRecord } from '../repositories/history.repository';

function toSnakeCase(record: any) {
    return {
        id: record.id,
        timestamp: record.timestamp,
        prompt: record.prompt,
        winning_provider: record.winningProvider,
        winning_text: record.winningText,
        final_score: record.finalScore,
        evidence_score: record.evidenceScore,
        consensus_score: record.consensusScore,
        sentiment_score: record.sentimentScore,
        evidence_snippets_json: record.evidenceSnippetsJson,
        all_candidates_json: record.allCandidatesJson,
    };
}

export async function getHistoryHandler(req: Request, res: Response, next: NextFunction) {
    try {
        const offset = parseInt(req.query.offset as string) || 0;
        const limit = parseInt(req.query.limit as string) || 10;

        const records = await getHistoryRecords(offset, limit);

        res.status(200).json(records.map(toSnakeCase));
    } catch (err) {
        next(err);
    }
}

export async function deleteHistoryHandler(req: Request, res: Response, next: NextFunction) {
    try {
        const id = parseInt(req.params.id as string);

        if (isNaN(id)) {
            res.status(400).json({ success: false, message: 'Invalid ID' });
            return;
        }

        await deleteHistoryRecord(id);

        res.status(200).json({
            success: true,
            message: 'History item deleted',
        });
    } catch (err) {
        next(err);
    }
}
