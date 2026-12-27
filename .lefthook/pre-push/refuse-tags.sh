#!/usr/bin/env bash
# git hands over one line per ref: <local ref> <local sha> <remote ref> <remote sha>
if awk '$1 != "(delete)" && $3 ~ "^refs/tags/" { found = 1 } END { exit !found }'; then
	echo 'Tags are set by Release Please, never by hand.' >&2
	exit 1
fi
