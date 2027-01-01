## Local source graph

Start code navigation at the repository root with Graphify 0.9.107.

```sh
graphify query 'CartDrawer' --seed 'src_components_cartdrawer_cartdrawer' --depth '1' --budget '500'
```

Change the seed for other symbols. Confirm results in source and search directly for gaps.
The graph covers only the files listed in `graphify-out/rebuild.py`. With the Graphify
Python environment active, run `python -I graphify-out/rebuild.py` locally after source
changes. Check paths, symbols and the diff before sharing. Keep data and caches out.
