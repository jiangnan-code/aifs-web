import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type {
  AlertQuery,
  AlertVO,
  FormForm,
  FormQuery,
  FormVO,
  PatientForm,
  PatientQuery,
  PatientVO,
  PlanForm,
  PlanQuery,
  PlanVO,
  RecordVO,
  TaskForm,
  TaskQuery,
  TaskVO,
  TurnResult
} from './types';

// ---------------------------------------------------------------- 患者
export const listPatient = (query?: PatientQuery): AxiosPromise<PageResult<PatientVO>> =>
  request({ url: '/followup/patient/list', method: 'get', params: query });
export const getPatient = (id: string | number): AxiosPromise<PatientVO> =>
  request({ url: '/followup/patient/' + id, method: 'get' });
export const addPatient = (data: PatientForm, autoEnroll = true) =>
  request({ url: '/followup/patient', method: 'post', data, params: { autoEnroll } });
export const updatePatient = (data: PatientForm) => request({ url: '/followup/patient', method: 'put', data });
export const delPatient = (ids: string | number | Array<string | number>) =>
  request({ url: '/followup/patient/' + ids, method: 'delete' });
export const enrollPatient = (id: string | number, planId: string | number) =>
  request({ url: `/followup/patient/${id}/enroll/${planId}`, method: 'post' });
export const patientRecords = (id: string | number): AxiosPromise<RecordVO[]> =>
  request({ url: `/followup/patient/${id}/records`, method: 'get' });

// ---------------------------------------------------------------- 表单
export const listForm = (query?: FormQuery): AxiosPromise<PageResult<FormVO>> =>
  request({ url: '/followup/form/list', method: 'get', params: query });
export const formOptions = (): AxiosPromise<FormVO[]> => request({ url: '/followup/form/options', method: 'get' });
export const getForm = (id: string | number): AxiosPromise<FormVO> =>
  request({ url: '/followup/form/' + id, method: 'get' });
export const addForm = (data: FormForm) => request({ url: '/followup/form', method: 'post', data });
export const updateForm = (data: FormForm) => request({ url: '/followup/form', method: 'put', data });
export const delForm = (ids: string | number | Array<string | number>) =>
  request({ url: '/followup/form/' + ids, method: 'delete' });

// ---------------------------------------------------------------- 计划
export const listPlan = (query?: PlanQuery): AxiosPromise<PageResult<PlanVO>> =>
  request({ url: '/followup/plan/list', method: 'get', params: query });
export const planOptions = (): AxiosPromise<PlanVO[]> => request({ url: '/followup/plan/options', method: 'get' });
export const getPlan = (id: string | number): AxiosPromise<PlanVO> =>
  request({ url: '/followup/plan/' + id, method: 'get' });
export const addPlan = (data: PlanForm) => request({ url: '/followup/plan', method: 'post', data });
export const updatePlan = (data: PlanForm) => request({ url: '/followup/plan', method: 'put', data });
export const delPlan = (ids: string | number | Array<string | number>) =>
  request({ url: '/followup/plan/' + ids, method: 'delete' });

// ---------------------------------------------------------------- 任务
export const listTask = (query?: TaskQuery): AxiosPromise<PageResult<TaskVO>> =>
  request({ url: '/followup/task/list', method: 'get', params: query });
export const getTask = (id: string | number): AxiosPromise<TaskVO> =>
  request({ url: '/followup/task/' + id, method: 'get' });
export const addTask = (data: TaskForm) => request({ url: '/followup/task', method: 'post', data });
export const updateTask = (data: TaskForm) => request({ url: '/followup/task', method: 'put', data });
export const cancelTask = (ids: string | number | Array<string | number>, reason?: string) =>
  request({ url: '/followup/task/cancel/' + ids, method: 'put', params: { reason } });
export const sendTaskSms = (id: string | number) => request({ url: `/followup/task/${id}/sms`, method: 'post' });
export const taskLink = (id: string | number): AxiosPromise<string> =>
  request({ url: `/followup/task/${id}/link`, method: 'get' });
export const taskRecords = (id: string | number): AxiosPromise<RecordVO[]> =>
  request({ url: `/followup/task/${id}/records`, method: 'get' });
export const submitManual = (id: string | number, values: Record<string, any>): AxiosPromise<TurnResult> =>
  request({ url: `/followup/task/${id}/manual`, method: 'post', data: values });
export const dispatchNow = () => request({ url: '/followup/task/dispatch', method: 'post' });

// ---------------------------------------------------------------- 对话
export const dialogStatus = (): AxiosPromise<{ llm: boolean }> =>
  request({ url: '/followup/dialog/status', method: 'get' });
export const simulateDialog = (data: {
  formId: string | number;
  patientName?: string;
  deptName?: string;
}): AxiosPromise<TurnResult> => request({ url: '/followup/dialog/simulate', method: 'post', data });
export const startDialog = (taskId: string | number): AxiosPromise<TurnResult> =>
  request({ url: `/followup/dialog/start/${taskId}`, method: 'post' });
export const replyDialog = (recordId: string | number, text: string): AxiosPromise<TurnResult> =>
  request({
    url: '/followup/dialog/reply',
    method: 'post',
    data: { recordId, text },
    headers: { repeatSubmit: false }
  });
export const getRecord = (id: string | number): AxiosPromise<RecordVO> =>
  request({ url: `/followup/dialog/record/${id}`, method: 'get' });

// ---------------------------------------------------------------- 工单
export const listAlert = (query?: AlertQuery): AxiosPromise<PageResult<AlertVO>> =>
  request({ url: '/followup/alert/list', method: 'get', params: query });
export const claimAlert = (id: string | number) => request({ url: `/followup/alert/${id}/claim`, method: 'put' });
export const handleAlert = (id: string | number, handleResult: string) =>
  request({ url: `/followup/alert/${id}/handle`, method: 'put', data: { handleResult } });

// ---------------------------------------------------------------- 看板 / 科研
export const dashboard = (days = 30): AxiosPromise<any> =>
  request({ url: '/followup/stats/dashboard', method: 'get', params: { days } });
export const researchOverview = (planId: string | number, timepoint?: string): AxiosPromise<any> =>
  request({ url: '/followup/research/overview', method: 'get', params: { planId, timepoint } });
export const researchCodebook = (planId: string | number): AxiosPromise<any[]> =>
  request({ url: '/followup/research/codebook', method: 'get', params: { planId } });
export const researchPreview = (
  planId: string | number,
  format: string,
  includeAll: boolean
): AxiosPromise<string[][]> =>
  request({ url: '/followup/research/preview', method: 'get', params: { planId, format, includeAll } });

// ---------------------------------------------------------------- 患者自填（免登录）
export const publicForm = (token: string): AxiosPromise<any> =>
  request({ url: `/followup/public/form/${token}`, method: 'get', headers: { isToken: false } });
export const publicSubmit = (token: string, values: Record<string, any>): AxiosPromise<any> =>
  request({
    url: `/followup/public/form/${token}`,
    method: 'post',
    data: values,
    headers: { isToken: false, repeatSubmit: false }
  });

// ---------------------------------------------------------------- 宣教
export const listEducation = (query?: any): AxiosPromise<PageResult<any>> =>
  request({ url: '/followup/education/list', method: 'get', params: query });
export const educationOptions = (): AxiosPromise<any[]> =>
  request({ url: '/followup/education/options', method: 'get' });
export const getEducation = (id: string | number): AxiosPromise<any> =>
  request({ url: '/followup/education/' + id, method: 'get' });
export const addEducation = (data: any) => request({ url: '/followup/education', method: 'post', data });
export const updateEducation = (data: any) => request({ url: '/followup/education', method: 'put', data });
export const delEducation = (ids: string | number | Array<string | number>) =>
  request({ url: '/followup/education/' + ids, method: 'delete' });
export const pushEducation = (patientIds: Array<string | number>, educationIds: Array<string | number>) =>
  request({ url: '/followup/education/push', method: 'post', data: { patientIds, educationIds } });
export const educationRecords = (query: any): AxiosPromise<PageResult<any>> =>
  request({ url: '/followup/education/records', method: 'get', params: query });
export const educationStats = (): AxiosPromise<any[]> => request({ url: '/followup/education/stats', method: 'get' });
export const publicEducation = (token: string): AxiosPromise<any> =>
  request({ url: `/followup/public/edu/${token}`, method: 'get', headers: { isToken: false } });

// ---------------------------------------------------------------- 质控
export const listQc = (query: any): AxiosPromise<PageResult<any>> =>
  request({ url: '/followup/qc/list', method: 'get', params: query });
export const qcStats = (): AxiosPromise<any> => request({ url: '/followup/qc/stats', method: 'get' });
export const sampleQc = (size: number, days: number) =>
  request({ url: '/followup/qc/sample', method: 'post', params: { size, days } });
export const reviewQc = (id: string | number, data: any) => request({ url: `/followup/qc/${id}`, method: 'put', data });

// ---------------------------------------------------------------- 满意度 / 报表
export const satisfactionStats = (days = 30): AxiosPromise<any> =>
  request({ url: '/followup/stats/satisfaction', method: 'get', params: { days } });
export const dashboardByOrg = (days: number, orgName?: string): AxiosPromise<any> =>
  request({ url: '/followup/stats/dashboard', method: 'get', params: { days, orgName } });
export const importPatients = (file: File): AxiosPromise<any> => {
  const fd = new FormData();
  fd.append('file', file);
  return request({
    url: '/followup/patient/import',
    method: 'post',
    data: fd,
    headers: { 'Content-Type': 'multipart/form-data', repeatSubmit: false }
  });
};
export const fhirBundle = (planId: string | number, includeAll: boolean): AxiosPromise<any> =>
  request({ url: '/followup/fhir/Bundle', method: 'get', params: { planId, includeAll } });

// ---------------------------------------------------------------- 患者端智能体（免登录，令牌访问）
const pub = { isToken: false, repeatSubmit: false } as any;
export const appHome = (token: string): AxiosPromise<any> =>
  request({ url: `/followup/public/app/${token}`, method: 'get', headers: pub });
export const appAsk = (token: string, question: string): AxiosPromise<any> =>
  request({ url: `/followup/public/app/${token}/ask`, method: 'post', data: { question }, headers: pub });
export const appFeedback = (token: string, logId: string | number, helpful: boolean) =>
  request({
    url: `/followup/public/app/${token}/feedback/${logId}`,
    method: 'post',
    params: { helpful },
    headers: pub
  });
export const appArticle = (token: string, id: string | number): AxiosPromise<any> =>
  request({ url: `/followup/public/app/${token}/article/${id}`, method: 'get', headers: pub });
export const appCheckin = (token: string, data: any): AxiosPromise<any> =>
  request({ url: `/followup/public/app/${token}/checkin`, method: 'post', data, headers: pub });
export const appSupport = (token: string): AxiosPromise<any[]> =>
  request({ url: `/followup/public/app/${token}/support`, method: 'get', headers: pub });
export const patientAppLink = (id: string | number): AxiosPromise<string> =>
  request({ url: `/followup/patient/${id}/appLink`, method: 'get' });

// ---------------------------------------------------------------- 风险模型
export const riskModels = (): AxiosPromise<any[]> => request({ url: '/followup/risk/model/list', method: 'get' });
export const getRiskModel = (id: string | number): AxiosPromise<any> =>
  request({ url: `/followup/risk/model/${id}`, method: 'get' });
export const saveRiskModel = (data: any) => request({ url: '/followup/risk/model', method: 'post', data });
export const delRiskModel = (id: string | number) => request({ url: `/followup/risk/model/${id}`, method: 'delete' });
export const tryRiskModel = (id: string | number, values: Record<string, any>): AxiosPromise<any> =>
  request({ url: `/followup/risk/model/${id}/try`, method: 'post', data: values, headers: { repeatSubmit: false } });
export const assessPatient = (patientId: string | number, modelId: string | number, act = false): AxiosPromise<any> =>
  request({ url: `/followup/risk/assess/${patientId}/${modelId}`, method: 'post', params: { act } });
export const riskAssessments = (query: any): AxiosPromise<PageResult<any>> =>
  request({ url: '/followup/risk/assessment/list', method: 'get', params: query });
export const riskStats = (): AxiosPromise<any> => request({ url: '/followup/risk/assessment/stats', method: 'get' });

// ---------------------------------------------------------------- 双向转诊 / 会诊
export const listReferral = (query: any): AxiosPromise<PageResult<any>> =>
  request({ url: '/followup/referral/list', method: 'get', params: query });
export const getReferral = (id: string | number): AxiosPromise<any> =>
  request({ url: `/followup/referral/${id}`, method: 'get' });
export const referralStats = (days = 365): AxiosPromise<any> =>
  request({ url: '/followup/referral/stats', method: 'get', params: { days } });
export const createReferral = (data: any): AxiosPromise<any> =>
  request({ url: '/followup/referral', method: 'post', data });
export const referralAction = (
  id: string | number,
  action: 'accept' | 'visit' | 'close' | 'reject' | 'cancel',
  data: any = {}
) => request({ url: `/followup/referral/${id}/${action}`, method: 'put', data });
export const listConsult = (query: any): AxiosPromise<PageResult<any>> =>
  request({ url: '/followup/consult/list', method: 'get', params: query });
export const addConsult = (data: any) => request({ url: '/followup/consult', method: 'post', data });
export const delConsult = (id: string | number) => request({ url: `/followup/consult/${id}`, method: 'delete' });

// ---------------------------------------------------------------- 报告 / 工作量
export const patientReport = (id: string | number): AxiosPromise<any> =>
  request({ url: `/followup/report/patient/${id}`, method: 'get' });
export const workloadStats = (days = 30): AxiosPromise<any[]> =>
  request({ url: '/followup/stats/workload', method: 'get', params: { days } });
