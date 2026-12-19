import MyDataHelps, { SurveyResultV2, SurveyResultsV2Query } from "@careevolution/mydatahelps-js";

export async function queryAllSurveyResultsV2(query: SurveyResultsV2Query): Promise<SurveyResultV2[]> {
    let page = await MyDataHelps.querySurveyResultsV2(query);
    let results = page.surveyResults;
    while (page.nextPageID) {
        page = await MyDataHelps.querySurveyResultsV2({ ...query, pageID: page.nextPageID });
        results = results.concat(page.surveyResults);
    }
    return results;
}
