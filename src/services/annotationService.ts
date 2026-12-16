import httpRequest from '@/utils/httpRequest';

const annotationService = {
  // Lấy toàn bộ annotation của 1 lượt thi (GET /attempts/:id/annotations)
  list: (attemptId: string | number) => httpRequest.get(`/attempts/${attemptId}/annotations`),
};

export { annotationService };
export default annotationService;
