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
