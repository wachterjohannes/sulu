<?php

/*
 * This file is part of Sulu.
 *
 * (c) Sulu GmbH
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

namespace Sulu\Bundle\AdminBundle\Tests\Unit\Command;

use PHPUnit\Framework\TestCase;
use Sulu\Bundle\AdminBundle\Command\UpdateBuildCommand;
use Symfony\Component\Console\Tester\CommandTester;
use Symfony\Component\Filesystem\Filesystem;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\MockResponse;

class UpdateBuildCommandTest extends TestCase
{
    private const ASSET_FILES = [
        'app.js',
        'index.js',
        'package.json',
        'webpack.config.js',
        'babel.config.json',
        '.browserslistrc',
        '.npmrc',
        'postcss.config.js',
    ];

    private const PACKAGE_JSON = '{"dependencies": {"react": "^17.0.0", "mobx": "^4.0.0"}}';

    private Filesystem $filesystem;

    private string $projectDir;

    private string|false $path;

    /**
     * @var string[]
     */
    private array $requestedUrls = [];

    protected function setUp(): void
    {
        $this->filesystem = new Filesystem();
        $this->projectDir = \sys_get_temp_dir() . '/' . \uniqid('sulu-update-build-', true);
        $this->path = \getenv('PATH');

        foreach (self::ASSET_FILES as $file) {
            $this->filesystem->dumpFile($this->getAssetPath($file), $this->getRemoteContent($file));
        }

        $this->filesystem->dumpFile($this->projectDir . '/public/build/admin/main.old.js', 'old');
    }

    protected function tearDown(): void
    {
        \putenv(false === $this->path ? 'PATH' : 'PATH=' . $this->path);
        $this->filesystem->remove($this->projectDir);
    }

    public function testDownloadBuildAndCleanupInstalledDependencies(): void
    {
        $installedFiles = [
            'package-lock.json',
            'bun.lock',
            'bun.lockb',
            'yarn.lock',
            'pnpm-lock.yaml',
            'node_modules/react/package.json',
        ];
        foreach ($installedFiles as $file) {
            $this->filesystem->dumpFile($this->getAssetPath($file), 'old');
        }

        $commandTester = $this->createCommandTester('3.0.14');

        $this->assertSame(0, $commandTester->execute([]));

        foreach ($installedFiles as $file) {
            $this->assertFileDoesNotExist($this->getAssetPath($file));
        }
        $this->assertDirectoryDoesNotExist($this->getAssetPath('node_modules'));
        $this->assertFileDoesNotExist($this->projectDir . '/public/build/admin/main.old.js');
        $this->assertStringEqualsFile($this->projectDir . '/public/build/admin/main.new.js', 'new');
        $this->assertSame([
            ...\array_map(
                fn (string $file) => 'https://raw.githubusercontent.com/sulu/skeleton/3.0.14/assets/admin/' . $file,
                self::ASSET_FILES
            ),
            'https://codeload.github.com/sulu/skeleton/zip/3.0.14',
        ], $this->requestedUrls);
    }

    public function testOverwriteChangedFile(): void
    {
        $this->filesystem->dumpFile($this->getAssetPath('webpack.config.js'), 'changed');

        $commandTester = $this->createCommandTester('3.0.14');
        $commandTester->setInputs(['y']);

        $this->assertSame(0, $commandTester->execute([]));
        $this->assertStringEqualsFile(
            $this->getAssetPath('webpack.config.js'),
            $this->getRemoteContent('webpack.config.js')
        );
        $this->assertFileExists($this->projectDir . '/public/build/admin/main.new.js');
    }

    public function testBuildWithOwnDependencies(): void
    {
        $this->installNpm(0);
        $this->filesystem->dumpFile(
            $this->getAssetPath('package.json'),
            '{"dependencies": {"react": "^16.0.0", "own-package": "^1.0.0"}}'
        );
        $this->filesystem->dumpFile($this->getAssetPath('package-lock.json'), 'old');

        $commandTester = $this->createCommandTester('3.0.14');
        $commandTester->setInputs(['n', 'y', 'y']);

        $this->assertSame(0, $commandTester->execute([]));
        $this->assertSame(
            ['dependencies' => ['react' => '^17.0.0', 'own-package' => '^1.0.0', 'mobx' => '^4.0.0']],
            \json_decode((string) \file_get_contents($this->getAssetPath('package.json')), true)
        );
        $this->assertFileDoesNotExist($this->getAssetPath('package-lock.json'));
        $this->assertStringEqualsFile($this->getAssetPath('npm.log'), "install\nrun build\n");
        $this->assertFileExists($this->projectDir . '/public/build/admin/main.old.js');
    }

    public function testBuildAborted(): void
    {
        $this->filesystem->dumpFile($this->getAssetPath('app.js'), 'own code');

        $commandTester = $this->createCommandTester('3.0.14');
        $commandTester->setInputs(['', 'n']);

        $this->assertSame(UpdateBuildCommand::EXIT_CODE_ABORTED_MANUAL_BUILD, $commandTester->execute([]));
        $this->assertStringEqualsFile($this->getAssetPath('app.js'), 'own code');
    }

    public function testInstallFails(): void
    {
        $this->installNpm(1);
        $this->filesystem->dumpFile($this->getAssetPath('app.js'), 'own code');

        $commandTester = $this->createCommandTester('3.0.14');
        $commandTester->setInputs(['n', 'y']);

        $this->assertSame(
            UpdateBuildCommand::EXIT_CODE_COULD_NOT_INSTALL_NPM_PACKAGES,
            $commandTester->execute([])
        );
        $this->assertStringEqualsFile($this->getAssetPath('npm.log'), "install\n");
    }

    public function testDevelopmentVersionUsesBranchOfSkeleton(): void
    {
        $this->installNpm(0);

        $commandTester = $this->createCommandTester('dev-feature/react');
        $commandTester->setInputs(['y', '', 'y']);

        // the default branch changes with every version of sulu
        $defaultBranch = (new \ReflectionClassConstant(UpdateBuildCommand::class, 'DEFAULT_DEV_VERSION'))->getValue();
        $this->assertIsString($defaultBranch);

        $this->assertSame(0, $commandTester->execute([]));
        $this->assertSame(
            'https://raw.githubusercontent.com/sulu/skeleton/' . $defaultBranch . '/assets/admin/app.js',
            $this->requestedUrls[0]
        );
        $this->assertStringEqualsFile($this->getAssetPath('npm.log'), "install\nrun build\n");
    }

    private function createCommandTester(string $suluVersion): CommandTester
    {
        $httpClient = new MockHttpClient(function(string $method, string $url) use ($suluVersion): MockResponse {
            $this->requestedUrls[] = $url;

            return new MockResponse(
                \str_starts_with($url, 'https://codeload.github.com/')
                    ? $this->createArchive($suluVersion)
                    : $this->getRemoteContent(\basename($url))
            );
        });

        return new CommandTester(new UpdateBuildCommand($httpClient, $this->projectDir, $suluVersion));
    }

    private function createArchive(string $suluVersion): string
    {
        $file = $this->projectDir . '/skeleton.zip';
        $zip = new \ZipArchive();
        $zip->open($file, \ZipArchive::CREATE | \ZipArchive::OVERWRITE);
        $zip->addFromString('skeleton-' . $suluVersion . '/public/build/admin/main.new.js', 'new');
        $zip->close();

        return (string) \file_get_contents($file);
    }

    /**
     * Installs a "npm" which only logs its arguments.
     */
    private function installNpm(int $exitCode): void
    {
        $this->filesystem->dumpFile(
            $this->projectDir . '/bin/npm',
            "#!/bin/sh\necho \"$@\" >> npm.log\nexit " . $exitCode . "\n"
        );
        $this->filesystem->chmod($this->projectDir . '/bin/npm', 0755);
        \putenv('PATH=' . $this->projectDir . '/bin:' . $this->path);
    }

    private function getRemoteContent(string $file): string
    {
        return 'package.json' === $file ? self::PACKAGE_JSON : 'content of ' . $file;
    }

    private function getAssetPath(string $file): string
    {
        return $this->projectDir . '/assets/admin/' . $file;
    }
}
