export type CreateHistoryDTO = {
    prompt: string;
    winningProvider: string;
    winningText: string;
    finalScore: number;
    evidenceScore: number;
    consensusScore: number;
    sentimentScore: number;
    evidenceSnippetsJson: string;
    allCandidatesJson: string;
};
