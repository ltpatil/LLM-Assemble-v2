import prisma from '../db/client';
import { CreateHistoryDTO } from '../dto/history.dto';
import { NotFoundError } from '../errors/app.error';
import logger from '../config/logger.config';

export async function createHistoryRecord(data: CreateHistoryDTO) {
    const record = await prisma.queryHistory.create({ data });
    logger.info(`Saved query to history: ID ${record.id}`);
    return record;
}

export async function getHistoryRecords(offset: number = 0, limit: number = 10) {
    const records = await prisma.queryHistory.findMany({
        orderBy: { timestamp: 'desc' },
        skip: offset,
        take: limit,
    });
    logger.info(`Fetched ${records.length} history records`);
    return records;
}

export async function deleteHistoryRecord(id: number) {
    const record = await prisma.queryHistory.findUnique({ where: { id } });

    if (!record) {
        throw new NotFoundError('History item not found');
    }

    await prisma.queryHistory.delete({ where: { id } });
    logger.info(`Deleted history record: ID ${id}`);
    return true;
}
