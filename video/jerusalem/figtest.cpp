#include "people.h"
#include <chrono>
int main(int c, char **v) { auto t = std::chrono::steady_clock::now(); size_t n = 0; for (int k = 0; k < WALK; k++) for (int p = 0; p < POSES; p++) n += sculpt(walker(k, p), .014f, v[1]).t.size(); for (int k = 0; k < STAND; k++) n += sculpt(stander(k), .008f, v[1]).t.size(); printf("%zu triangles in %.1f s\n", n, std::chrono::duration<double>(std::chrono::steady_clock::now() - t).count()); (void)c; }
