#define _POSIX_C_SOURCE 200809L

#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <goose/goose.h>

static int run_packages(int argc, char **argv, GooseFramework *framework) {
    (void)argc;
    (void)argv;
    char **node = goose_framework_get_userdata(framework);
    if (setenv("NIMP_ENGINE", "libgoose", 1) != 0) {
        perror("nimp: set engine");
        return 1;
    }
    execv(node[0], node);
    int error = errno;
    fprintf(stderr, "nimp: cannot start Node.js: %s\n", strerror(error));
    return error == ENOENT ? 127 : 126;
}

int main(int argc, char **argv) {
    if (argc < 3) {
        fputs("nimp: start this launcher through bin/nimp\n", stderr);
        return 2;
    }

    GooseFramework framework = {0};
    goose_framework_set_tool_name(&framework, "nimp");
    goose_framework_set_tool_version(&framework, NIMP_VERSION);
    goose_framework_set_tool_description(&framework, "A package manager for Node.js");
    goose_framework_set_config_file(&framework, "nimp.yaml");
    goose_framework_set_userdata(&framework, argv + 1);

    if (argc == 4 && (strcmp(argv[3], "--version") == 0 ||
                      strcmp(argv[3], "-v") == 0 ||
                      strcmp(argv[3], "-V") == 0)) {
        puts(framework.tool_version);
        return 0;
    }

    if (argc > 3 && strcmp(argv[3], "task") == 0)
        return goose_main(&framework, argc - 2, argv + 2);

    if (goose_framework_add_command(&framework, "packages", "Manage Node.js packages",
                                    run_packages) != 0)
        return 1;
    char *dispatch[] = {argv[0], "packages", NULL};
    return goose_main(&framework, 2, dispatch);
}
