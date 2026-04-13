import os
import requests
from requests.auth import HTTPBasicAuth
from dotenv import load_dotenv

load_dotenv()

JIRA_BASE_URL = os.getenv("JIRA_BASE_URL", "")
JIRA_USERNAME = os.getenv("JIRA_USERNAME", "")
JIRA_API_TOKEN = os.getenv("JIRA_API_TOKEN", "")
JIRA_PROJECT = os.getenv("JIRA_DEFAULT_PROJECT", "DTA")

AUTH = HTTPBasicAuth(JIRA_USERNAME, JIRA_API_TOKEN)
HEADERS = {"Accept": "application/json", "Content-Type": "application/json"}


def search_issues(jql: str = None, max_results: int = 20):
    if not jql:
        jql = f"project = {JIRA_PROJECT} AND issuetype != Epic ORDER BY created DESC"
    url = f"{JIRA_BASE_URL}/rest/api/3/search/jql"
    params = {
        "jql": jql,
        "maxResults": max_results,
        "fields": "summary,status,assignee,priority,created,updated,parent",
    }
    resp = requests.get(url, headers=HEADERS, auth=AUTH, params=params)
    resp.raise_for_status()
    data = resp.json()
    issues = []
    for item in data.get("issues", []):
        fields = item["fields"]
        assignee = fields.get("assignee")
        parent = fields.get("parent")
        epic = parent["fields"]["summary"] if parent and parent.get("fields", {}).get("issuetype", {}).get("name") == "Epic" else None
        epic_key = parent["key"] if epic else None
        issues.append({
            "key": item["key"],
            "summary": fields["summary"],
            "status": fields["status"]["name"],
            "priority": fields.get("priority", {}).get("name", ""),
            "assignee": assignee["displayName"] if assignee else None,
            "epic": epic,
            "epic_key": epic_key,
            "created": fields["created"],
            "updated": fields["updated"],
        })
    return issues


def get_issue(issue_key: str):
    url = f"{JIRA_BASE_URL}/rest/api/3/issue/{issue_key}"
    params = {"fields": "summary,status,assignee,priority,description,created,updated,comment"}
    resp = requests.get(url, headers=HEADERS, auth=AUTH, params=params)
    resp.raise_for_status()
    item = resp.json()
    fields = item["fields"]
    assignee = fields.get("assignee")
    return {
        "key": item["key"],
        "summary": fields["summary"],
        "status": fields["status"]["name"],
        "priority": fields.get("priority", {}).get("name", ""),
        "assignee": assignee["displayName"] if assignee else None,
        "created": fields["created"],
        "updated": fields["updated"],
    }
