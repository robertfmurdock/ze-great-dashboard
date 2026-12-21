# Carry Lambda settings across Dashboard upgrades

Use this example in the repository that owns your stack. It adds a widget grant,
a dedicated bearer reference and a 500 ms client template retry budget to the
packaged Lambda. The default [deployment](../../docs/aws-setup.md) needs none of
these steps. The example uses preview widgets and the commercial AWS partition.

## Try the handoff offline after installation

Copy [compose.mjs](compose.mjs), [operator.json](operator.json),
[incidents.yaml](../../boards/incidents.yaml) and
[incidents-grants.json](../widgets/incidents-grants.json) into one directory.
Run there with Node 22+ and jq. Pin the YAML library directly so the script can
preserve CloudFormation tags and comments across package changes.

The following fixture deliberately approves **public** access for synthetic data.
Anyone with access to this board can submit arbitrary request bodies using the
granted bearer. Never pair this example approval with a private feed.

```sh
npm install --save-exact @continuous-excellence/ze-great-dashboard-aws@0.44.1 yaml@2.9.1
export ENABLE_PRERELEASE_FEATURES=true
npm exec -- ze-great-dashboard-aws validate --viewer-policy --board-config incidents.yaml
```

After reviewing the public result, create the local fixture inputs.

```sh
cat > parameters.json <<'JSON'
[
  {"ParameterKey":"LambdaArtifactBucket","ParameterValue":"test-artifacts"},
  {"ParameterKey":"ApprovedViewerPolicy","ParameterValue":"public"}
]
JSON
```

Package and review in fresh directories. Keep the four input files and parameters
under operator control. For the upgrade, install
`npm install --save-exact @continuous-excellence/ze-great-dashboard-aws@0.44.2`,
repeat validation, then repeat this block with `version=0.44.2`.

```sh
version=0.44.1
npm exec -- ze-great-dashboard-aws package --board-config incidents.yaml \
  --parameters parameters.json --output "release-$version"
node compose.mjs "release-$version" operator.json incidents-grants.json "review-$version"
diff -u "release-$version/template.yml" "review-$version/template.yml" || test "$?" = 1
jq . "review-$version/execution-policy.json"
```

Expect exactly three additions under `Resources.ServerFunction.Properties.Environment.Variables`.
Check the grant against the board's manifest digest, endpoint and resource.
Check the retry budget against the function timeout. The script rejects collisions,
unknown settings and a missing preview flag or approval. It checks the fixture's
grant shape. Dashboard enforces viewer approval and the actual grant at runtime.
The operator owns these checks across versions, including review of changes to the
base template, parameter values, IAM and the final stack change set. Stop if the
resource layout changes. No generated file needs editing.

## Adapt for a protected deployment

1. Substitute your board, [reviewed viewer policy](../../docs/aws-setup.md#4-package-the-release),
   bucket and [widget grant](../../docs/board-configuration.md). Protect these
   approvals separately from board edits. Supply the full ARN in operator.json.
   Keep a dedicated Secrets Manager SecretString containing the JSON bearer map
   keyed by the grant's credential (`feed` here). Keep values out of files,
   commands and logs. Leave the source credential map in `SecretReference` separate.
2. Review the policy addition for the **CloudFormation execution role**.
   It grants only `secretsmanager:GetSecretValue` on that ARN. The operator
   applies it separately and checks key policy and scoped decrypt access if using
   a customer-managed key. No widget read permission goes to the Lambda role.
   [CloudFormation resolves the reference](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/dynamic-references-secretsmanager.html)
   when configuring the function. Anyone able to read decrypted Lambda configuration
   may see the bearer. Check the [4 KB environment limit](https://docs.aws.amazon.com/lambda/latest/dg/configuration-envvars.html)
   including the resolved map. Rotation requires a function resource update.
3. Run the [upload and deployment steps](../../docs/aws-setup.md#5-upload-and-deploy)
   yourself after review. Use the release directory for the unchanged ZIP,
   upload destination and parameters. Set `--template-file` to the **review**
   directory's template. The deploy command in deployment.json still points
   to the unextended template. Verify the protected gateway and widget reading.
4. To remove the extension, package a built-in board with ordinary parameters
   and the preview flag unset. Deploy its original template and retire the
   extra execution permission. Remove the script and uninstall yaml if unused.

For ECS, reuse the grant and approval review. In your task definition put
nonsecret settings under container `Environment` and inject `WIDGET_BEARERS`
through [Secrets with ValueFrom](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/secrets-envvar-secrets-manager.html).
Grant the task execution role access to the secret. The application task role
keeps its existing responsibilities. Replace tasks after rotation. The example
script handles Lambda only.
