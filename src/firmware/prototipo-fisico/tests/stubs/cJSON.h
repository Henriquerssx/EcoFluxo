#pragma once
#include <stddef.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>
#include <string>
#include <vector>

struct cJSON {
  enum Type { OBJ, ARR, STR, NUM, BOOL, NUL } type;
  std::string key;
  std::string strVal;
  const char* valuestring = nullptr;
  double valuedouble = 0.0;
  std::vector<cJSON*> children;
  cJSON* next = nullptr;
  explicit cJSON(Type t) : type(t) {}
  ~cJSON() { for (auto* c : children) delete c; }
};

namespace mock_cjson {
struct Parser {
  const char* s;
  size_t len;
  size_t i = 0;
  void ws() { while (i < len && isspace((unsigned char)s[i])) i++; }
  bool parseStr(std::string& out) {
    if (i >= len || s[i] != '"') return false;
    i++;
    out.clear();
    while (i < len && s[i] != '"') {
      if (s[i] == '\\' && i + 1 < len) { i++; out.push_back(s[i++]); }
      else out.push_back(s[i++]);
    }
    if (i >= len || s[i] != '"') return false;
    i++;
    return true;
  }
  cJSON* parseVal() {
    ws();
    if (i >= len) return nullptr;
    char c = s[i];
    if (c == '{') {
      i++;
      auto* obj = new cJSON(cJSON::OBJ);
      ws();
      if (i < len && s[i] == '}') { i++; return obj; }
      while (i < len) {
        ws();
        std::string k;
        if (!parseStr(k)) { delete obj; return nullptr; }
        ws();
        if (i >= len || s[i] != ':') { delete obj; return nullptr; }
        i++;
        cJSON* v = parseVal();
        if (!v) { delete obj; return nullptr; }
        v->key = k;
        if (!obj->children.empty()) obj->children.back()->next = v;
        obj->children.push_back(v);
        ws();
        if (i < len && s[i] == ',') { i++; continue; }
        if (i < len && s[i] == '}') { i++; return obj; }
        delete obj; return nullptr;
      }
      delete obj; return nullptr;
    }
    if (c == '[') {
      i++;
      auto* arr = new cJSON(cJSON::ARR);
      ws();
      if (i < len && s[i] == ']') { i++; return arr; }
      while (i < len) {
        cJSON* v = parseVal();
        if (!v) { delete arr; return nullptr; }
        if (!arr->children.empty()) arr->children.back()->next = v;
        arr->children.push_back(v);
        ws();
        if (i < len && s[i] == ',') { i++; continue; }
        if (i < len && s[i] == ']') { i++; return arr; }
        delete arr; return nullptr;
      }
      delete arr; return nullptr;
    }
    if (c == '"') {
      auto* st = new cJSON(cJSON::STR);
      if (!parseStr(st->strVal)) { delete st; return nullptr; }
      st->valuestring = st->strVal.c_str();
      return st;
    }
    if (c == '-' || isdigit((unsigned char)c)) {
      size_t start = i;
      if (s[i] == '-') i++;
      while (i < len && (isdigit((unsigned char)s[i]) || s[i] == '.' || s[i] == 'e' || s[i] == 'E' || s[i] == '+' || s[i] == '-')) i++;
      std::string num(s + start, i - start);
      char* end = nullptr;
      double val = strtod(num.c_str(), &end);
      if (!end || *end != '\0') return nullptr;
      auto* nm = new cJSON(cJSON::NUM);
      nm->valuedouble = val;
      return nm;
    }
    if (i + 4 <= len && strncmp(s + i, "true", 4) == 0) { i += 4; return new cJSON(cJSON::BOOL); }
    if (i + 5 <= len && strncmp(s + i, "false", 5) == 0) { i += 5; return new cJSON(cJSON::BOOL); }
    if (i + 4 <= len && strncmp(s + i, "null", 4) == 0) { i += 4; return new cJSON(cJSON::NUL); }
    return nullptr;
  }
};
}  // namespace mock_cjson

inline cJSON* cJSON_ParseWithLength(const char* value, size_t len) {
  if (!value) return nullptr;
  mock_cjson::Parser p{value, len, 0};
  cJSON* r = p.parseVal();
  if (!r) return nullptr;
  p.ws();
  if (p.i != p.len) { delete r; return nullptr; }
  return r;
}
inline void cJSON_Delete(cJSON* item) { delete item; }
inline bool cJSON_IsObject(const cJSON* item) { return item && item->type == cJSON::OBJ; }
inline bool cJSON_IsArray(const cJSON* item) { return item && item->type == cJSON::ARR; }
inline bool cJSON_IsString(const cJSON* item) { return item && item->type == cJSON::STR; }
inline bool cJSON_IsNumber(const cJSON* item) { return item && item->type == cJSON::NUM; }
inline const cJSON* cJSON_GetObjectItemCaseSensitive(const cJSON* obj, const char* key) {
  if (!obj || obj->type != cJSON::OBJ || !key) return nullptr;
  for (auto* c : obj->children) if (c->key == key) return c;
  return nullptr;
}
inline int cJSON_GetArraySize(const cJSON* arr) { return (arr && arr->type == cJSON::ARR) ? (int)arr->children.size() : 0; }
inline const cJSON* cJSON_GetArrayItem(const cJSON* arr, int idx) {
  if (!arr || arr->type != cJSON::ARR || idx < 0 || (size_t)idx >= arr->children.size()) return nullptr;
  return arr->children[idx];
}
#define cJSON_ArrayForEach(el, arr) for (el = ((arr) && (arr)->type == cJSON::ARR && !(arr)->children.empty()) ? (arr)->children[0] : nullptr; el != nullptr; el = el->next)
